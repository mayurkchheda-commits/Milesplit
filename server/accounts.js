import mongoose from 'mongoose';
import {randomBytes,scrypt as scryptCallback,timingSafeEqual,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
const digest=x=>createHash('sha256').update(x).digest('hex');
const userSchema=new mongoose.Schema({email:{type:String,unique:true,required:true},name:String,salt:String,passwordHash:String,trips:[{id:String,name:String,encrypted:String,_id:false}]},{timestamps:true});
const sessionSchema=new mongoose.Schema({tokenHash:{type:String,unique:true},userId:{type:mongoose.Schema.Types.ObjectId,required:true},expires:{type:Date,expires:0}});
const User=mongoose.model('V2User',userSchema),Session=mongoose.model('V2Session',sessionSchema);
const err=(status,message)=>Object.assign(new Error(message),{status});
const cookie='milemate_session';
function token(req){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||''}
async function user(req){const t=token(req);if(!/^[a-f0-9]{64}$/.test(t))return null;const session=await Session.findOne({tokenHash:digest(t),expires:{$gt:new Date()}}).lean();return session?User.findById(session.userId):null}
const publicUser=u=>({id:String(u._id),email:u.email,name:u.name});
const validEmail=x=>typeof x==='string'&&x.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const validPassword=x=>typeof x==='string'&&x.length>=12&&x.length<=128;
const validName=x=>typeof x==='string'&&x.trim().length>0&&x.length<=60;
const limit=new Map();
function rate(req){const k=req.ip||req.socket.remoteAddress||'unknown';const now=Date.now();if(limit.size>10000)for(const [key,v] of limit)if(v.until<=now)limit.delete(key);if(limit.size>10000&&!limit.has(k))throw err(429,'Please retry later');const a=limit.get(k)||{count:0,until:now+15*60*1000};if(a.until<=now){a.count=0;a.until=now+15*60*1000}if(++a.count>12)throw err(429,'Too many account attempts; retry later');limit.set(k,a)}
function protect(req,res,next){const origin=req.get('origin');const host=req.get('host');if(req.method!=='GET'&&(!origin||!(origin==='https://'+host||process.env.NODE_ENV!=='production'&&origin==='http://'+host)))return next(err(403,'Request origin not allowed'));res.set('Cache-Control','no-store');next()}
async function issue(req,res,u){const old=token(req);if(old)await Session.deleteOne({tokenHash:digest(old)});const t=randomBytes(32).toString('hex');await Session.create({tokenHash:digest(t),userId:u._id,expires:new Date(Date.now()+30*86400000)});res.cookie(cookie,t,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:30*86400000});res.json({user:publicUser(u)})}
function key(){const k=process.env.ACCOUNT_ENCRYPTION_KEY||'';if(!/^[a-f0-9]{64}$/i.test(k))throw err(503,'Cloud trip library is not configured');return Buffer.from(k,'hex')}
function encrypt(secret){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv),enc=Buffer.concat([c.update(secret,'utf8'),c.final()]);return [iv,c.getAuthTag(),enc].map(x=>x.toString('hex')).join('.')}
function decrypt(value){const [iv,tag,enc]=value.split('.').map(x=>Buffer.from(x,'hex')),d=createDecipheriv('aes-256-gcm',key(),iv);d.setAuthTag(tag);return Buffer.concat([d.update(enc),d.final()]).toString('utf8')}
export function mountAccounts(app,getTrip){
 app.use('/api/account',protect);
 app.post('/api/account/register',async(req,res)=>{rate(req);const {email,password,name}=req.body||{};if(!validEmail(email)||!validPassword(password)||!validName(name))throw err(400,'Use a valid email, name and password of at least 12 characters');const normalized=email.trim().toLowerCase(),salt=randomBytes(16).toString('hex'),passwordHash=(await scrypt(password,salt,64)).toString('hex');let u;try{u=await User.create({email:normalized,name:name.trim(),salt,passwordHash,trips:[]})}catch(e){if(e.code===11000)throw err(409,'Account already exists');throw e}await issue(req,res,u)});
 app.post('/api/account/login',async(req,res)=>{rate(req);const {email,password}=req.body||{};if(!validEmail(email)||!validPassword(password))throw err(401,'Invalid email or password');const u=await User.findOne({email:email.trim().toLowerCase()});const hash=await scrypt(password,u?.salt||'invalid-user-dummy-salt',64);if(!u||!timingSafeEqual(hash,Buffer.from(u.passwordHash,'hex')))throw err(401,'Invalid email or password');await issue(req,res,u)});
 app.get('/api/account/me',async(req,res)=>{const u=await user(req);res.json({user:u?publicUser(u):null,cloudEnabled:/^[a-f0-9]{64}$/i.test(process.env.ACCOUNT_ENCRYPTION_KEY||'')})});
 app.post('/api/account/logout',async(req,res)=>{const t=token(req);if(t)await Session.deleteOne({tokenHash:digest(t)});res.clearCookie(cookie,{path:'/',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'});res.json({ok:true})});
 app.post('/api/account/profile',async(req,res)=>{const u=await user(req);if(!u)throw err(401,'Sign in first');if(!validName(req.body.name))throw err(400,'Invalid name');u.name=req.body.name.trim();await u.save();res.json({user:publicUser(u)})});
 app.get('/api/account/trips',async(req,res)=>{const u=await user(req);if(!u)throw err(401,'Sign in first');key();res.json({trips:u.trips.map(t=>({id:t.id,name:t.name,secret:decrypt(t.encrypted)}))})});
 app.post('/api/account/trips',async(req,res)=>{const u=await user(req);if(!u)throw err(401,'Sign in first');const {id,secret}=req.body||{};const d=await getTrip(id,secret);if(u.trips.length>=100&&!u.trips.some(t=>t.id===id))throw err(400,'Trip library limit reached');const encrypted=encrypt(secret);await User.updateOne({_id:u._id},{$pull:{trips:{id}}});await User.updateOne({_id:u._id},{$push:{trips:{id,name:d.trip.name,encrypted}}});res.json({ok:true})});
}
