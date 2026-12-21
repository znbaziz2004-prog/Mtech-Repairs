import Hero from '../components/Hero.jsx';
import Marquee from '../components/Marquee.jsx';
import Pillars from '../components/Pillars.jsx';
import WhatWeDo from '../components/WhatWeDo.jsx';
import WorkshopShowcase from '../components/WorkshopShowcase.jsx';
import DeviceSelector from '../components/DeviceSelector.jsx';
import BoardLevel from '../components/BoardLevel.jsx';
import WhyChooseUs from '../components/WhyChooseUs.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import StatsBand from '../components/StatsBand.jsx';
import Testimonials from '../components/Testimonials.jsx';
import CtaBand from '../components/CtaBand.jsx';
import useDocumentMeta from '../utils/useDocumentMeta.js';


export default function Home() {
  useDocumentMeta(
    'Mtech & Repairs | Mobile Phone Repairs, Buy & Sell, Accessories in Grays',
    'Professional mobile phone repairs, board-level microsoldering, refurbished devices, trade-ins, and accessories at 23 High Street, Grays, RM17 6NB.',
    'mobile phone repair Grays, iPhone repair RM17, Samsung repair Grays, screen replacement, battery replacement, microsoldering UK, buy refurbished phones, sell phone Grays'
  );

  return (
    <>
      <Hero />
      <Marquee />
      <Pillars />
      <WhatWeDo />
      <WorkshopShowcase />
      <DeviceSelector />
      <BoardLevel />
      <WhyChooseUs />
      <HowItWorks />
      <StatsBand />
      <Testimonials />
      <CtaBand />
    </>
  );
}
