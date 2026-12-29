import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),esbuild=require(process.env.ESBUILD_PATH||'esbuild');
const root=new URL('../',import.meta.url),jsx=(type,props)=>({type,props});
const code=path=>esbuild.transformSync(fs.readFileSync(new URL(path,root),'utf8'),{loader:'tsx',format:'cjs',target:'es2022',jsx:'automatic'}).code;
function evaluate(path,mocks,globals={}){const module={exports:{}},exports=module.exports;vm.runInNewContext(code(path),{...globals,module,exports,URLSearchParams,require:id=>{assert.ok(id in mocks,id);return mocks[id];}});return module.exports;}
const basic={'react/jsx-runtime':{jsx,jsxs:jsx},react:{Fragment:'fragment'},'next/link':{__esModule:true,default:'a'},'next/cache':{unstable_cache:f=>f},'next/navigation':{notFound:()=>{throw Error('404');}},'lucide-react':new Proxy({},{get:(_,key)=>key})};
// Run the actual ad document-boundary component and policy, only mocking the
// framework Link element/pathname so native vs Next navigation remains observable.
const adPolicy=evaluate('src/lib/adsense.ts',basic,{process:{env:{}}});
const nextLink=props=>jsx('a',{...props,'data-next-link':true});
function boundaryLink(pathname){return evaluate('src/components/ads/ad-route-link.tsx',{...basic,'next/link':{__esModule:true,default:nextLink},'next/navigation':{usePathname:()=>pathname},'@/lib/adsense':adPolicy});}
const pagination=evaluate('src/lib/catalog-pagination.ts',basic);
const nav=evaluate('src/components/common/catalog-pagination.tsx',{...basic,'@/lib/catalog-pagination':pagination});
const nodes=t=>!t||typeof t!=='object'?[]:typeof t.type==='function'?nodes(t.type(t.props)):[t,...[t.props?.children].flat(Infinity).flatMap(nodes)];
for(const category of ['community','used-cars'])test(`${category}: actual page links cover every row after the first thirty`,async()=>{
 const rows=Array.from({length:97},(_,i)=>({id:String(i+1),title:'Title '+i,content:'Content',createdAt:new Date(),board:{name:'Board'},author:{nickname:'Public nickname'},brand:{slug:'brand',nameKo:'Brand'},model:{slug:String(i+1)},mileageKm:10000,price:1000000}));
 const calls=[];const model={count:async()=>rows.length,findMany:async q=>{calls.push(q);return rows.slice(q.skip,q.skip+q.take);}};
 const mocks={...basic,'@/components/ads/ad-route-link':boundaryLink(`/${category}`),'@/lib/catalog-pagination':pagination,'@/components/common/catalog-pagination':nav,'@/lib/db':{prisma:{post:model,usedCarListing:model,board:{findMany:async()=>[]},carBrand:{findMany:async()=>[]}}},'@/lib/finance':{formatKoreanMoney:String},'@/components/ads/ad-banner':{__esModule:true,default:'aside'},'@/components/cars/car-image':{CarImage:'img'},'@/lib/metadata':{carDisplayName:(b,m)=>!m?b:(m.startsWith(b+' ')?m:b+' '+m)},'@/components/common/contextual-cross-links':{ContextualCrossLinks:()=>null},'@/lib/seo-jsonld':new Proxy({},{get:(_,k)=>(...args)=>({type:String(k),args})})};
 const app=evaluate(`src/app/${category}/page.tsx`,mocks);let page=1;const found=[];
 do{
  const tree=await app.default({searchParams:Promise.resolve({page:String(page)})});const anchors=nodes(tree).filter(n=>n.type==='a');const links=anchors.map(n=>n.props.href);
  if(category==='community'){
   const write=anchors.find(n=>n.props.href==='/community/write');assert.ok(write,'write link retained');assert.equal(write.props['data-next-link'],undefined,'public to ad-free write must be native');
   const posts=anchors.filter(n=>n.props.href.startsWith('/community/')&&!n.props.href.endsWith('/write'));assert.ok(posts.length);assert.ok(posts.every(n=>n.props['data-next-link']===true),'ordinary post links remain Next navigation');
  }
  found.push(...links.filter(h=>h.startsWith('/'+category+'/')&&!h.endsWith('/write')).map(h=>h.split('/').pop()));
  const next=links.find(h=>new URL(h,'https://car.huzy.net').searchParams.get('page')===String(page+1));
  if(!next)break;assert.ok(++page<10);
 }while(true);
 assert.deepEqual(found,rows.map(r=>r.id));assert.ok(calls.every(q=>q.take===30));
 await assert.rejects(()=>app.default({searchParams:Promise.resolve({page:'5'})}),/404/);
 const meta=await app.generateMetadata({searchParams:Promise.resolve({page:'2'})});assert.equal(meta.alternates.canonical,`https://car.huzy.net/${category}?page=2`);
});
test('actual boundary Link keeps public navigation and crosses ad-free paths natively in both directions',()=>{
 for(const [from,to,native] of [['/community','/community/1',false],['/community','/community/write',true],['/community/write','/community',true],['/auth/login','/auth/register',false],['/guide','/privacy',true],['/privacy','/guide',true]]){
  const Link=boundaryLink(from).default;const node=nodes(Link({href:to,children:'link'}))[0];
  assert.equal(node.props.href,to);assert.equal(node.props['data-next-link']===true,!native,`${from} -> ${to}`);
 }
});
test('invalid pages are rejected and filters survive navigation',()=>{
 for(const x of ['0','-1','2.5','bad',['2'],'9999999999999999999'])assert.equal(pagination.catalogPage(x),null);
 assert.equal(pagination.catalogPage(undefined),1);
 const href=pagination.catalogPageHref('/community',2,{board:'free',q:'엔진 & 정비'}),url=new URL(href,'https://car.huzy.net');assert.equal(url.searchParams.get('q'),'엔진 & 정비');assert.equal(url.searchParams.get('board'),'free');assert.equal(url.searchParams.get('page'),'2');
});
test('pagination totalPages and next-link cap match MAX_CATALOG_PAGE (500) at 15001+ rows',async()=>{
 assert.equal(pagination.catalogTotalPages(15000),500);
 assert.equal(pagination.catalogTotalPages(15001),500);
 const navTree500=nav.CatalogPagination({path:'/used-cars',page:500,total:15001,filters:{}});
 const navNodes=nodes(navTree500);
 const navLinks=navNodes.filter(n=>n.type==='a').map(n=>n.props.href);
 assert.ok(!navLinks.some(h=>h.includes('page=501')),'page 500 must not link to 404 page 501');
 assert.ok(navLinks.some(h=>h.includes('page=499')),'page 500 must preserve prev link');
 const navText=navNodes.filter(n=>n.type==='span').map(n=>[n.props?.children].flat(Infinity).join('')).join(' ');
 assert.ok(navText.includes('500 / 500'),`expected capped 500 / 500 totalPages, got: ${navText}`);
 const sampleRow={id:'r1',title:'Title',content:'Content',createdAt:new Date(),board:{name:'Board'},author:{nickname:'Nick'},brand:{slug:'hyundai',nameKo:'현대'},model:{slug:'avante',nameKo:'아반떼'},year:2023,mileageKm:10000,price:20000000,accidentHistory:'NONE',region:'서울',fuelType:'GASOLINE'};
 const model={count:async()=>15001,findMany:async()=>[sampleRow]};
 const app=evaluate('src/app/used-cars/page.tsx',{...basic,'@/lib/catalog-pagination':pagination,'@/components/common/catalog-pagination':nav,'@/lib/db':{prisma:{usedCarListing:model,carBrand:{findMany:async()=>[]}}},'@/lib/finance':{formatKoreanMoney:String},'@/components/ads/ad-banner':{__esModule:true,default:'aside'},'@/components/cars/car-image':{CarImage:'img'},'@/lib/metadata':{carDisplayName:(b,m)=>!m?b:(m.startsWith(b+' ')?m:b+' '+m)},'@/lib/seo-jsonld':new Proxy({},{get:(_,k)=>(...args)=>({type:String(k),args})})});
 const page500Tree=await app.default({searchParams:Promise.resolve({page:'500'})});
 const page500Links=nodes(page500Tree).filter(n=>n.type==='a').map(n=>n.props.href);
 assert.ok(!page500Links.some(h=>h.includes('page=501')),'used-cars page 500 must not emit 404 page=501 link');
 await assert.rejects(()=>app.default({searchParams:Promise.resolve({page:'501'})}),/404/);
});
