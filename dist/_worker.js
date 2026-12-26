export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(/^\/(v1|api\/site-audit|socket\.io)(\/|$)/.test(url.pathname)){
      if(!env.API_ORIGIN) return new Response('API unavailable',{status:503});
      const api=new URL(env.API_ORIGIN);
      if(api.protocol!=='https:'||api.origin===url.origin) return new Response(null,{status:503});
      const upstream=new Request(api.origin+url.pathname+url.search,request);
      const result=await fetch(upstream,{redirect:'manual'});
      if(result.status===101) return result;
      const response=new Response(result.body,result);
      response.headers.set('Cache-Control','private, no-store');
      return response;
    }
    if(/^\/(demo|sign-in|register|login|signup|billing|home|overview|analytics|websites|domains|seo-reports|audit)(\/|$)/i.test(url.pathname)){
      url.pathname='/shell';
      return env.ASSETS.fetch(new Request(url,request));
    }
    return env.ASSETS.fetch(request);
  }
};
