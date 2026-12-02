type Destination = 'talent' | 'opportunities' | 'work' | 'pitch' | 'orders';

export default function SiteNav({signedIn=false,current}:{signedIn?:boolean;current?:Destination}) {
 return <header>
  <a className="brand" href="/">Pawak<span>.</span></a>
  <nav aria-label="Main navigation">
   <a href="/" aria-current={current==='talent'?'page':undefined}>Browse professionals</a>
   <a href="/opportunities" aria-current={current==='opportunities'?'page':undefined}>Find paid work</a>
   {signedIn&&<a href="/orders" aria-current={current==='orders'?'page':undefined}>Orders</a>}
   {signedIn&&<a href="/work" aria-current={current==='work'?'page':undefined}>My work</a>}
   <a href="/edit" aria-current={current==='pitch'?'page':undefined}>{signedIn?'My business':'Create your page'}</a>
  </nav>
 </header>;
}
