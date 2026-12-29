const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {update} = require('./edit.cjs');

const page = fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const stored = html => JSON.parse(/<script id="portfolioData"[^>]*>([\s\S]*?)<\/script>/.exec(html)[1]);

test('text that looks like HTML or a replace pattern survives a save',()=>{
  const items=[{name:"</script><b>$& $1 $'",image:'images/old.webp'}];
  const {html}=update(update(page,[{name:'First'}]).html,items);
  assert.deepEqual(stored(html),items);
  assert.equal(html.split('</script>').length,page.split('</script>').length);
});
test('uploaded covers become files, not page text',()=>{
  const {html,images}=update(page,[{name:'A',image:'data:image/webp;base64,'+Buffer.from('pic').toString('base64')}]);
  const [[name,bytes]]=Object.entries(images);
  assert.match(name,/^images\/[0-9a-f]{16}\.webp$/);
  assert.equal(bytes.toString(),'pic');
  assert.equal(stored(html)[0].image,name);
});
test('refuses to save when it would lose data',()=>{
  assert.throws(()=>update(page,[]));
  assert.throws(()=>update('<html></html>',[{name:'A'}]));
});
