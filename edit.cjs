// Local project editor. Run `node edit.cjs`; it is never deployed.
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const origin = 'http://127.0.0.1:4173';
const file = name => path.join(__dirname,name);
const block = /(<script id="portfolioData" type="application\/json">)[\s\S]*?(<\/script>)/;

// Uploaded covers arrive as data URLs; they become files so the page stays small.
function update(html,items){
  if(!Array.isArray(items)||!items.length)throw Error('Expected at least one project');
  if(!block.test(html))throw Error('portfolioData block is missing from index.html');
  const images={};
  const saved=items.map(item=>{
    const match=/^data:image\/(png|webp);base64,(.+)$/.exec(item.image||'');
    if(!match)return item;
    const bytes=Buffer.from(match[2],'base64');
    const name='images/'+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.'+match[1];
    images[name]=bytes;
    return {...item,image:name};
  });
  const json=JSON.stringify(saved,null,1).replaceAll('<','\\u003c');
  return {items:saved,images,html:html.replace(block,(_,start,end)=>start+json+end)};
}

async function handler(req,res){
  const send=(status,type,body)=>res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'}).end(body);
  try{
    if(req.method==='POST'&&req.url==='/save'){
      // Stops other websites open in the browser from writing to the repo.
      if(req.headers.origin!==origin)return send(403,'text/plain','Wrong origin');
      const chunks=[];
      for await(const chunk of req)chunks.push(chunk);
      const result=update(fs.readFileSync(file('index.html'),'utf8'),JSON.parse(Buffer.concat(chunks)));
      for(const [name,bytes] of Object.entries(result.images))fs.writeFileSync(file(name),bytes);
      fs.writeFileSync(file('index.html'),result.html);
      return send(200,'application/json',JSON.stringify(result.items));
    }
    if(req.url==='/'){
      const editor=fs.readFileSync(file('private/editor.html'),'utf8');
      return send(200,'text/html; charset=utf-8',fs.readFileSync(file('index.html'),'utf8').replace('</body>',()=>editor+'</body>'));
    }
    const image=/^\/(images\/[\w-]+\.(png|webp))$/.exec(req.url);
    if(image&&fs.existsSync(file(image[1])))return send(200,'image/'+image[2],fs.readFileSync(file(image[1])));
    send(404,'text/plain','Not found');
  }catch(error){
    console.error(error);
    send(500,'text/plain',error.message);
  }
}

if(require.main===module)http.createServer(handler).listen(4173,'127.0.0.1',()=>console.log('Edit projects at '+origin));
module.exports={update};
