const fs = require('node:fs');
fs.mkdirSync('public', {recursive:true});
fs.copyFileSync('index.html','public/index.html');
fs.cpSync('images','public/images',{recursive:true});
