import localFont from "next/font/local";
import { Comforter_Brush, JetBrains_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import ContactModal from "@/components/ContactModal";
import ProjectTransition from "@/components/ProjectTransition";
import SmoothScroll from "@/components/SmoothScroll";
import UiSoundEffects from "@/components/UiSoundEffects";
import CustomCursor from "@/components/CustomCursor";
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

export const metadata = {
  title: "Rahul Jha — Portfolio",
  description:
    "Quiet creator, bringing ideas to life, through motion, detail and softness.",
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
