import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {pages} from './content';
import {demoMode} from '../../demoMode';

export default function Metadata(){
  const {pathname}=useLocation();
  useEffect(()=>{
    const path=pathname.replace(/\/+$/,'')||'/';
    const page=!demoMode&&pages[path.toLowerCase()];
    const [title,description]=page||[demoMode?'Live demo':'Account','SiteIntel workspace'];
    document.title=title+' | SiteIntel';
    document.head.querySelectorAll('meta[name="description"],meta[name="robots"],meta[property^="og:"],link[rel="canonical"],script[data-site]').forEach(el=>el.remove());
    const add=(tag,attrs)=>{
      const el=document.createElement(tag);
      Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
      document.head.append(el);
      return el;
    };
    add('meta',{name:'description',content:description});
    if(!page) add('meta',{name:'robots',content:'noindex,nofollow'});
    else {
      const origin=new URL(import.meta.env.VITE_SITE_URL||location.origin).origin;
      add('link',{rel:'canonical',href:origin+path});
      for(const [key,content] of Object.entries({title:document.title,description,type:'website',url:origin+path,image:origin+'/share.svg'}))
        add('meta',{property:'og:'+key,content});
      add('script',{type:'application/ld+json','data-site':''}).textContent=JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,url:origin+path});
    }
    window.scrollTo(0,0);
  },[pathname]);
  return null;
}
