import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../../site-routes.js',import.meta.url),'utf8');
const sandbox={};
vm.runInNewContext(source,sandbox,{filename:'site-routes.js'});
const registry=sandbox.AdventureSiteRoutes;
if(!registry||registry.schemaVersion!==1||!Array.isArray(registry.routes)||!registry.routes.length){
  throw new Error('site-routes.js must expose a schemaVersion 1 AdventureSiteRoutes registry.');
}

export const SITE_ORIGIN=registry.origin;
export const siteRoutes=Object.freeze(registry.routes.map(route=>Object.freeze({...route})));
export const generatedRoutes=siteRoutes.filter(route=>route.publication==='generated-clean');
export const directRoutes=siteRoutes.filter(route=>route.publication==='root'||route.publication==='direct-clean');
export const sitemapRoutes=siteRoutes.filter(route=>route.sitemap);
export const browserRewriteRoutes=siteRoutes.filter(route=>route.browserRewrite);
export const cleanRouteMap=new Map(siteRoutes.map(route=>[route.path,route.source]));
export const routeByKey=new Map(siteRoutes.map(route=>[route.key,route]));
export const routeByActiveKey=new Map(siteRoutes.map(route=>[route.activeKey||route.key,route]));
export const navRoutes=group=>siteRoutes.filter(route=>route.navGroup===group);
// GitHub Pages redirects /x to /x/ when only x/index.html exists. Those routes declare canonicalPath
// so the canonical URL and the sitemap name the address that answers 200 directly.
export const canonicalFor=route=>`${SITE_ORIGIN}${route.canonicalPath||route.path}`;
