// Kiểm thử máy chủ: thư viện 02 Tài liệu gốc (chỉ đọc), giả lập DriveApp. Chạy: node frontend/tests/thu-vien-may-chu.test.js
const fs=require('fs'),vm=require('vm');
function F(id,ten,cha,opt={}){return Object.assign({id,ten,cha,con:[],tep:[]},opt)}
const root=F('web','Web học',null), d01=F('d01','01 Dữ liệu',root), g=F('g02','02 Tài liệu gốc',root), anh=F('anh','Anh chuyên ngành',g), esp=F('esp','ESP',anh), ngoai=F('x','Khác',root);
root.con=[d01,g,ngoai]; g.con=[anh]; anh.con=[esp];
const T=(id,ten,cha,mime,nd)=>({id,ten,cha,mime,nd});
const tData=T('data','webhoc-data.json',d01,'application/json','{}'); d01.tep=[tData];
const readme=T('rd','README.md',esp,'text/markdown','# Đọc tôi'), anhf=T('img','a.png',esp,'image/png',''), doc=T('gd','Ghi chú',esp,'application/vnd.google-apps.document',''), bimat=T('bm','bi-mat.txt',ngoai,'text/plain','x');
esp.tep=[readme,anhf,doc]; ngoai.tep=[bimat];
const all={}; [root,d01,g,anh,esp,ngoai].forEach(f=>all[f.id]=f); [tData,readme,anhf,doc,bimat].forEach(t=>all[t.id]=t);
const it=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}};
function wrapF(f){return{getId:()=>f.id,getName:()=>f.ten,getParents:()=>it(f.cha?[wrapF(f.cha)]:[]),getFolders:()=>it(f.con.map(wrapF)),getFiles:()=>it(f.tep.map(wrapT)),getFoldersByName:n=>it(f.con.filter(c=>c.ten===n).map(wrapF)),getLastUpdated:()=>new Date()}}
function wrapT(t){return{getId:()=>t.id,getName:()=>t.ten,getParents:()=>it([wrapF(t.cha)]),getMimeType:()=>t.mime,getSize:()=>t.nd.length,getLastUpdated:()=>new Date(),getBlob:()=>({getDataAsString:()=>t.nd})}}
const ctx={console,DriveApp:{getFolderById:id=>wrapF(all[id]),getFileById:id=>wrapT(all[id])},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>({ID_FILE_DU_LIEU:'data'})[k]||null})},
 Utilities:{formatDate:()=>'2026-12-11T00:00:00+07:00',getUuid:()=>'u'},
 UrlFetchApp:{fetch:(u,o)=>({getResponseCode:()=>200,getContentText:()=>'Nội dung Docs '+u.split('/files/')[1].split('/')[0]})},
 ScriptApp:{getOAuthToken:()=>'tok'},ContentService:{}};
vm.createContext(ctx);
fs.readdirSync(require('path').join(__dirname,'..','..','apps-script')).filter(f=>f.endsWith('.gs')).forEach(f=>vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','apps-script',f),'utf8'),ctx));
const a=require('assert');
const giong=(x,y)=>a.deepStrictEqual(JSON.parse(JSON.stringify(x)),y);   // dữ liệu từ máy chủ giả thuộc vùng khác, phải chép lại mới so chặt được
const ds=ctx.lenhThuVienLietKe({});
a.equal(ds.goc.id,'g02'); giong(ds.mucs.map(m=>[m.ten,m.duongDan.join('/')]),[['Anh chuyên ngành',''],['ESP','Anh chuyên ngành'],['Ghi chú','Anh chuyên ngành/ESP'],['README.md','Anh chuyên ngành/ESP'],['a.png','Anh chuyên ngành/ESP']]);
a.equal(ds.mucs.some(m=>m.id==='bm'),false,'không lộ file ngoài 02');
const ds2=ctx.lenhThuVienLietKe({thuMucId:'esp'}); giong(ds2.mucs.map(m=>m.ten),['Ghi chú','README.md','a.png']); giong(ds2.mucs[0].duongDan,['Anh chuyên ngành','ESP']);
a.throws(()=>ctx.lenhThuVienLietKe({thuMucId:'x'}),e=>e.ma==='NGOAI_THU_VIEN');
let r=ctx.lenhThuVienDocFile({fileId:'rd'}); giong([r.docDuoc,r.noiDung,r.duongDan.join('/')],[true,'# Đọc tôi','Anh chuyên ngành/ESP']);
r=ctx.lenhThuVienDocFile({fileId:'img'}); giong([r.docDuoc,r.noiDung],[false,null]);
r=ctx.lenhThuVienDocFile({fileId:'gd'}); a.equal(r.noiDung,'Nội dung Docs gd');
a.throws(()=>ctx.lenhThuVienDocFile({fileId:'bm'}),e=>e.ma==='NGOAI_THU_VIEN');
a.throws(()=>ctx.lenhThuVienDocFile({fileId:'data'}),e=>e.ma==='NGOAI_THU_VIEN','webhoc-data.json nằm ngoài 02');
a.ok(ctx.bangLenh_().thuVienLietKe && ctx.bangLenh_().thuVienDocFile);
console.log('Đạt 10 kiểm thử máy chủ thư viện');
