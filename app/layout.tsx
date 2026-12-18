import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'Memio — Muistot löytävät toisensa',description:'Omat muistot, valokuvat ja sukupuu. Memio kulkee mukana.',manifest:'/manifest.webmanifest',icons:{icon:'/memio-icon.png',apple:'/memio-icon.png'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fi"><body>{children}</body></html>}
