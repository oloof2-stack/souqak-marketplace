import { localEnv } from './local-runtime.mjs';
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { randomUUID, randomBytes } from 'node:crypto';
export async function fixtures() {
  const e = localEnv();
  const auth = createClient(e.SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,options)=>fetch(url,{...options,redirect:'error'})}});
  const sql = postgres(e.DATABASE_URL,{ssl:false,max:2,connect_timeout:10});
  const run = randomUUID(); const password = randomBytes(24).toString('hex'); const users = {};
  try {
    for (const role of ['customer','other','seller','admin','owner']) {
      const email = `${role}-${run}@example.test`;
      const {data,error} = await auth.auth.admin.createUser({email,password,email_confirm:true});
      if(error || !data.user) throw new Error('Local fixture auth creation failed');
      users[role]={id:data.user.id,email,password};
    }
    const product = randomUUID(), scarce = randomUUID(), category = randomUUID(), seller = randomUUID();
    await sql.begin(async tx=>{
      for(const [role,u] of Object.entries(users)) {
        await tx`insert into marketplace.profiles(id,full_name) values (${u.id},${'TEST '+role})`;
        const balance=role==='customer'?500:role==='other'?0:0;
        const [w]=await tx`insert into marketplace.wallets(user_id,balance) values (${u.id},${balance}) returning id`;
        if(balance) await tx`insert into marketplace.wallet_transactions(wallet_id,transaction_type,direction,amount,balance_before,balance_after,idempotency_key,description) values (${w.id},'adjustment','credit',${balance},0,${balance},${run},'LOCAL TEST ONLY')`;
        await tx`insert into marketplace.reward_points(user_id) values (${u.id})`;
        if(['admin','owner'].includes(role)) await tx`insert into marketplace.admin_roles(user_id,role) values (${u.id},${role})`;
      }
      await tx`insert into marketplace.sellers(id,user_id,store_name,status) values (${seller},${users.seller.id},'TEST store','active')`;
      await tx`insert into marketplace.categories(id,name_ar,name_en,slug) values (${category},'TEST','TEST',${run})`;
      await tx`insert into marketplace.products(id,seller_id,category_id,name_ar,price,stock,is_active) values (${product},${seller},${category},'TEST product',50,10,true),(${scarce},${seller},${category},'TEST scarce',50,1,true)`;
      await tx`insert into marketplace.coupons(code,discount_type,discount_value,usage_limit) values (${run.toUpperCase()},'fixed',10,1)`;
    });
    return {users,product,scarce,coupon:run.toUpperCase()};
  } finally {await sql.end({timeout:5});}
}
if (process.argv.includes('--seed')) { const f=await fixtures(); console.log(JSON.stringify(f,null,2)); }

