import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Pawak · Get paid for your skills',icons:{icon:'/favicon.svg'},description:'Build your professional profile, showcase your work, share your services and rates, and connect directly with clients.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

