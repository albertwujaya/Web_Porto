const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

// Public GitHub user ID for albertwujaya. A username change cannot transfer access.
const owner = 198240033;
const sessionName = '__Host-portfolio';
const flowName = '__Host-portfolio-flow';
const random = () => crypto.randomBytes(32).toString('base64url');
const cookie = (key,value,seconds) =>
  key+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds;

function session(secret,origin,expires){
  const signature=crypto.createHmac('sha256',secret)
    .update(JSON.stringify([origin,owner,expires])).digest('base64url');
  return expires+'.'+signature;
}
function valid(value,secret,origin){
  const expires=Number(value.split('.')[0]);
  if(!Number.isSafeInteger(expires)||expires<=Date.now())return false;
  const expected=Buffer.from(session(secret,origin,expires));
  const supplied=Buffer.from(value);
  return supplied.length===expected.length && crypto.timingSafeEqual(supplied,expected);
}
function screen(message){
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Han · Portfolio admin</title>
  <style>body{background:#1A1110;color:#FAEBD7;display:grid;place-items:center;margin:0;min-height:100dvh;font:16px/1.6 system-ui}
  main{max-width:25rem;padding:2rem}b,a{color:#FFBA00}h1{letter-spacing:-.05em}
  .login{display:block;padding:.8rem 1rem;background:#FAEBD7;color:#1A1110;border-radius:2rem;text-align:center;font-weight:700;text-decoration:none;margin:2rem 0}.login:hover{background:#FFBA00}</style>
  <main><b>Han / Admin</b><h1>Project editor</h1>${message}<a href="/">Return to portfolio</a></main></html>`;
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; img-src 'self' data:; connect-src 'self'");
  function send(status,body){res.statusCode=status;res.end(body)}
  function redirect(dest){res.setHeader('Location',dest);send(303,'')}
  const {ADMIN_ORIGIN:origin,GITHUB_CLIENT_ID:id,GITHUB_CLIENT_SECRET:secret,SESSION_SECRET:key}=process.env;
  if(!origin||!id||!secret||!key||key.length<32||!/^https:\/\/[a-z0-9.-]+$/.test(origin)){
    return send(503,screen('<p>Administrator sign-in is not configured.</p>'));
  }
  if(req.headers.host!==new URL(origin).host)return send(403,screen('<p>Use the production domain to sign in.</p>'));
  const params=new URL(req.url,origin).searchParams;
  const cookies=Object.fromEntries((req.headers.cookie||'').split(/;\s*/).map(pair=>pair.split('=')));
  const callback=origin+'/api/admin';
  if(req.method==='POST' && params.has('logout') && req.headers.origin===origin){
    res.setHeader('Set-Cookie',[cookie(sessionName,'',0),cookie(flowName,'',0)]);
    return redirect('/');
  }
  if(req.method!=='GET')return send(405,'Method not allowed');
  if(params.has('login')){
    const state=random(),verifier=random();
    const challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
    res.setHeader('Set-Cookie',cookie(flowName,state+'.'+verifier,600));
    return redirect('https://github.com/login/oauth/authorize?'+new URLSearchParams({
      client_id:id,redirect_uri:callback,state,code_challenge:challenge,code_challenge_method:'S256',scope:''
    }));
  }
  if(params.has('code')||params.has('error')){
    const [state,verifier]=(cookies[flowName]||'').split('.');
    res.setHeader('Set-Cookie',cookie(flowName,'',0));
    if(!state||!verifier||params.get('state')!==state||!params.get('code')){
      return send(403,screen('<p>Sign-in cancelled or expired. <a href="/admin">Try again</a></p>'));
    }
    try{
      const exchange=await fetch('https://github.com/login/oauth/access_token',{
        method:'POST',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000),
        body:new URLSearchParams({client_id:id,client_secret:secret,code:params.get('code'),redirect_uri:callback,code_verifier:verifier})
      });
      const token=await exchange.json();
      if(!exchange.ok||!token.access_token)throw Error();
      const profile=await fetch('https://api.github.com/user',{
        headers:{Authorization:'Bearer '+token.access_token,'User-Agent':'portfolio-admin',Accept:'application/vnd.github+json'},
        signal:AbortSignal.timeout(8000)
      });
      if(!profile.ok)throw Error();
      if((await profile.json()).id!==owner)return send(403,screen('<p>This GitHub account has no editor access.</p>'));
      const expires=Date.now()+3600000;
      res.setHeader('Set-Cookie',[cookie(flowName,'',0),cookie(sessionName,session(key,origin,expires),3600)]);
      return redirect('/admin');
    }catch{
      return send(502,screen('<p>GitHub sign-in failed. <a href="/admin">Try again</a></p>'));
    }
  }
  if(!valid(cookies[sessionName]||'',key,origin)){
    return send(200,screen('<p>Sign in with the portfolio owner’s account.</p><a class="login" href="/api/admin?login=1">Sign in with GitHub</a>'));
  }
  const read=file=>fs.readFileSync(path.join(process.cwd(),file),'utf8');
  const editor=read('private/editor.html');
  return send(200,read('index.html').replace('</body>',()=>editor+'</body>'));
};
