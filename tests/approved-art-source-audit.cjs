'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'design/approved-art-manifest.json'),'utf8')),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(Object.keys(manifest.originals).length,6);
for(const [name,art] of Object.entries(manifest.assets)){
 assert(manifest.originals[art.source],name+' must be derived from an approved owner PNG');
 assert.equal(hash(fs.readFileSync(path.join(root,'assets/approved',name+'.webp'))),art.sha256,name+' modified');
 assert(art.crop.length===4&&art.size.length===2&&art.size.every(v=>v>0));
}
if(process.env.KD_APPROVED_ORIGINALS)for(const art of Object.values(manifest.originals))assert.equal(hash(fs.readFileSync(path.join(process.env.KD_APPROVED_ORIGINALS,art.file))),art.sha256,art.file);
console.log('PASS: 6 approved source hashes, '+Object.keys(manifest.assets).length+' byte-verified derived art layers');
