/* Runs before the page draws. Light or dark: the link (?theme=dark), then the visitor's last choice, then their device */
document.documentElement.dataset.theme=new URLSearchParams(location.search).get('theme')||(()=>{try{return localStorage.theme}catch{}})()||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
/* a picture that fails to arrive is asked for again, up to four times; if the page's script fails, the page still opens */
addEventListener('error',e=>{const i=e.target;
  if(i.tagName==='SCRIPT'&&/app\.js/.test(i.src)){document.querySelector('.load')?.remove();document.body.classList.add('ready');return}
  const k=i.tagName==='image'?'href':'src';if(!/^ima?ge?$/i.test(i.tagName)||!i.getAttribute(k)||(i.tries=(i.tries||0)+1)>4)return;setTimeout(()=>i.setAttribute(k,i.getAttribute(k)),300*2**i.tries)},true);
/* Google Analytics, when the server is given an id */
(()=>{let c={};try{c=JSON.parse(document.querySelector('meta[name=ic-config]').content)}catch{}if(!c.ga||!/^G-[A-Z0-9]+$/.test(c.ga))return;
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',c.ga);
  const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+c.ga;document.head.append(s)})();
