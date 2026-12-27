import localFont from "next/font/local";
import { Comforter_Brush, JetBrains_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import ContactModal from "@/components/ContactModal";
import ProjectTransition from "@/components/ProjectTransition";
import SmoothScroll from "@/components/SmoothScroll";
import UiSoundEffects from "@/components/UiSoundEffects";
import CustomCursor from "@/components/CustomCursor";
import {
  AUTHOR,
  KEYWORDS,
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";

const gilroy = localFont({
  src: [
    { path: "../../public/fonts/Gilroy-Light.ttf", weight: "300", style: "normal" },
    { path: "../../public/fonts/Gilroy-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Gilroy-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../public/fonts/Gilroy-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../public/fonts/Gilroy-Heavy.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-gilroy",
  display: "swap",
});

// Machine.otf glyphs are already italic (Apparel-RegularIt); normal avoids faux double skew.
const machine = localFont({
  src: "../../public/fonts/Machine.otf",
  weight: "400",
  style: "normal",
  variable: "--font-machine",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const comforterBrush = Comforter_Brush({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-comforter-brush",
  display: "swap",
});

export const viewport = {
  themeColor: "#000000",
  colorScheme: "dark light",
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s — Rahul Jha",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR.name, url: SITE_URL }],
  creator: AUTHOR.name,
  publisher: AUTHOR.name,
  keywords: KEYWORDS,
  category: "technology",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    creator: AUTHOR.xHandle,
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${gilroy.variable} ${machine.variable} ${jetbrainsMono.variable} ${comforterBrush.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{if(location.pathname==="/"){if("scrollRestoration"in history)history.scrollRestoration="manual";if(location.hash)history.replaceState(null,"","/");window.scrollTo(0,0);}}catch(e){}})();',
          }}
        />
      </head>
      <body className="min-h-full bg-black text-white font-sans flex flex-col">
        <SmoothScroll />
        <UiSoundEffects />
        <CustomCursor />
        <Navbar />
        <ContactModal />
        <ProjectTransition />
        {children}
      </body>
    </html>
  );
}
