import {z} from 'zod';
import {db,owner,response} from '../../../lib/server';
import {getChatGPTUser} from '../../chatgpt-auth';
import {profileSchema} from '../../../lib/portfolio';
import {offersFor} from '../../../lib/offers';
import {offerPrice} from '../../../lib/checkout-contract.mjs';
import {ensureWorkSchema} from '../../../lib/work-schema.mjs';
export const dynamic='force-dynamic';
const inputSchema=z.object({slug:z.string().min(1).max(100),offerId:z.string().min(1).max(160),quantity:z.number().int().min(1).max(100),note:z.string().trim().max(1000).default(''),phone:z.string().trim().regex(/^$|^[1-9]\d{7,14}$/).default('')});
export async function GET(){
 const user=await owner();if(!user)return response({error:'Sign in to view your orders.'},401);
 await ensureWorkSchema(db());
 const rows=await db().prepare('SELECT id,buyer_id,seller_id,record,status,created_at FROM storefront_orders WHERE buyer_id=? OR seller_id=? ORDER BY created_at DESC LIMIT 100').bind(user,user).all<{id:string;buyer_id:string;seller_id:string;record:string;status:string;created_at:string}>();
 return response({orders:rows.results.map(row=>({...JSON.parse(row.record),id:row.id,status:row.status,createdAt:row.created_at,role:row.seller_id===user?'seller':'buyer'}))});
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return response({error:'Invalid origin.'},403);
 const user=await getChatGPTUser();if(!user)return response({error:'Sign in to request an order.'},401);
 let raw;try{const text=await req.text();if(text.length>6000)return response({error:'Request is too large.'},413);raw=JSON.parse(text)}catch{return response({error:'Invalid request.'},400)}
 const input=inputSchema.safeParse(raw);if(!input.success)return response({error:'Check the quantity and contact details.'},400);
 const p=input.data;
 await ensureWorkSchema(db());
 const row=await db().prepare('SELECT owner_id,published FROM portfolios WHERE slug=? AND published IS NOT NULL').bind(p.slug).first<{owner_id:string;published:string}>();
 if(!row)return response({error:'This business is not available.'},404);
 if(row.owner_id===user.userId)return response({error:'You cannot order from your own business.'},400);
 const profile=profileSchema.safeParse(JSON.parse(row.published));if(!profile.success)return response({error:'This listing is unavailable.'},404);
 const offer=offersFor(profile.data).find(x=>x.id===p.offerId);if(!offer)return response({error:'This listing is unavailable.'},404);
 const quantity=offer.kind==='product'?p.quantity:1;
 const now=new Date().toISOString(),id=crypto.randomUUID();
 const record={slug:p.slug,title:offer.title,kind:offer.kind||'service',quantity,unitPrice:offerPrice(offer),subtotalKes:offer.kesPrice?Number(offer.kesPrice)*quantity:null,note:p.note,buyerName:user.displayName,buyerEmail:user.email,buyerPhone:p.phone,sellerName:profile.data.name,sellerPhone:profile.data.phone,sellerEmail:profile.data.email};
 await db().prepare('INSERT INTO storefront_orders(id,buyer_id,seller_id,record,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(id,user.userId,row.owner_id,JSON.stringify(record),'pending',now,now).run();
 return response({id,status:'pending'},201);
}
export async function PATCH(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return response({error:'Invalid origin.'},403);
 const user=await owner();if(!user)return response({error:'Sign in to manage orders.'},401);
 let raw;try{const text=await req.text();if(text.length>2000)return response({error:'Request is too large.'},413);raw=JSON.parse(text)}catch{return response({error:'Invalid request.'},400)}
 const parsed=z.object({id:z.string().uuid(),status:z.enum(['confirmed','completed','cancelled'])}).safeParse(raw);if(!parsed.success)return response({error:'Invalid order status.'},400);
 await ensureWorkSchema(db());const {id,status}=parsed.data;
 const row=await db().prepare('SELECT seller_id,buyer_id,status FROM storefront_orders WHERE id=? AND (seller_id=? OR buyer_id=?)').bind(id,user,user).first<{seller_id:string;buyer_id:string;status:string}>();
 if(!row)return response({error:'Order not found.'},404);
 const allowed=row.seller_id===user?(row.status==='pending'?['confirmed','cancelled']:row.status==='confirmed'?['completed','cancelled']:[]):row.status==='pending'?['cancelled']:[];
 if(!allowed.includes(status))return response({error:'That status change is not available.'},409);
 const result=await db().prepare('UPDATE storefront_orders SET status=?,updated_at=? WHERE id=? AND status=?').bind(status,new Date().toISOString(),id,row.status).run();
 if(!result.meta.changes)return response({error:'Order changed. Refresh and try again.'},409);
 return response({id,status});
}
