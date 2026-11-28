import React from 'react';
import {
  FaArrowRight,
  FaCalendarAlt,
  FaCameraRetro,
  FaCompass,
  FaFire,
  FaGift,
  FaInstagram,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaMedal,
  FaMusic,
  FaPhoneAlt,
  FaRegSnowflake,
  FaRegStar,
  FaRoute,
  FaTrophy,
  FaUsers,
  FaWhatsapp,
} from 'react-icons/fa';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MetaData from '../container/MetaData';
import { SLOGAN } from '../utils/siteInfo';

// Paste the Carnival 2.0 Google Form link here when it is ready.
// While it is empty, every "Register" button opens WhatsApp with a pre-filled message instead.
const REGISTRATION_FORM_URL = '';

const whatsappRegisterUrl = `https://wa.me/917747906173?text=${encodeURIComponent(
  'Hi Suhane Safar! I want to register for Inter IIT Carnival 2.0 (Manali, 22-26 Jan 2027).'
)}`;
const registrationLink = REGISTRATION_FORM_URL || whatsappRegisterUrl;

const EVENT = {
  name: 'Inter IIT Carnival 2.0',
  dates: '22 - 26 January 2027',
  shortDates: '22 - 26 Jan',
  place: 'Manali, Himachal Pradesh',
};

const eventHighlights = [
  { label: 'Dates', value: EVENT.dates, icon: <FaCalendarAlt /> },
  { label: 'Destination', value: EVENT.place, icon: <FaMapMarkerAlt /> },
  { label: 'Format', value: '5 days of snow, games & celebration', icon: <FaTrophy /> },
  { label: 'Audience', value: 'Students from IITs across India', icon: <FaUsers /> },
];

const destinations = [
  {
    title: 'Solang Valley',
    copy: 'Snow-covered slopes, snow activities and the big outdoor games day of the carnival.',
  },
  {
    title: 'Atal Tunnel & Sissu',
    copy: 'A drive through the Atal Tunnel to the snowy Lahaul side, road and weather permitting.',
  },
  {
    title: 'Old Manali & Mall Road',
    copy: 'Cafes, music, local markets and the evening walks Manali is famous for.',
  },
  {
    title: 'Hadimba & Vashisht',
    copy: 'The cedar-forest Hadimba Temple and the natural hot springs of Vashisht village.',
  },
];

const itinerary = [
  {
    day: 'Day 1 · 22 Jan',
    title: 'Arrival in Manali',
    items: [
      'Arrive in Manali and check in',
      'Rest and settle in after the journey',
      'Evening bonfire, ice-breakers and team formation',
    ],
  },
  {
    day: 'Day 2 · 23 Jan',
    title: 'Solang Valley snow day',
    items: [
      'Full day at Solang Valley',
      'Optional snow activities such as skiing, snow scooter and paragliding (weather permitting)',
      'Inter-IIT snow games and team challenges',
      'Evening open mic, jamming and music night',
    ],
  },
  {
    day: 'Day 3 · 24 Jan',
    title: 'Atal Tunnel & Sissu',
    items: [
      'Drive through the Atal Tunnel to Sissu, subject to road and weather conditions',
      'Snow photography and group activities',
      'Return to Manali for the cultural night and competitions',
    ],
  },
  {
    day: 'Day 4 · 25 Jan',
    title: 'Local Manali & closing night',
    items: [
      'Hadimba Temple and Vashisht hot springs',
      'Old Manali cafes and Mall Road',
      'Grand finale: group dancing, medal distribution and closing ceremony',
    ],
  },
  {
    day: 'Day 5 · 26 Jan',
    title: 'Departure',
    items: ['Breakfast, check-out and the journey back home with new friends from across the IITs'],
  },
];

const activities = [
  {
    title: 'Evening Activities',
    icon: <FaMusic />,
    items: ['Bonfire nights', 'Open Mic', 'Singing & Jamming', 'Group Dancing', 'Medal Distribution', 'Closing Ceremony'],
  },
  {
    title: 'Games & Activities',
    icon: <FaCompass />,
    items: ['Snow games & team challenges', 'Inter-IIT competitions', 'Treasure hunt', 'Drawing & Sketching', 'Interactive group fun'],
  },
];

const prizes = [
  'Cash prizes for game and competition winners',
  'Overall winner trophy for the champions',
  'Medals for top performers',
  'Exclusive Carnival 2.0 T-shirts',
  'Surprise gifts and goodies',
  'Participation certificates for all participants',
];

const contacts = [
  { name: 'Prakhar', phone: '+91 89294 88460' },
  { name: 'Randhir', phone: '+91 97889 70763' },
  { name: 'Sutikshan', phone: '+91 93404 58478' },
  { name: 'Ronny', phone: '+91 77479 06173' },
];

const atmospherePoints = [
  'Travel, snow adventure and celebration in one itinerary',
  'Inter-IIT networking across campuses and backgrounds',
  'Sightseeing mixed with competitions and cultural nights',
  'A more social, memory-driven format than a standard trip',
];

const InterIITCarnival = () => {
  return (
    <div className="min-h-screen bg-[#f4f8ff] text-slate-900">
      <MetaData
        title="Inter IIT Carnival 2.0 | Manali, 22-26 January 2027 | Suhane Safar"
        description="Inter IIT Carnival 2.0 by Suhane Safar: 5 days of snow, games, competitions and celebration in Manali from 22 to 26 January 2027 for students from IITs across India."
        keywords="Inter IIT Carnival 2.0, Inter IIT Carnival, Suhane Safar, Manali, Solang Valley, Atal Tunnel, IIT students, winter carnival, January 2027"
        image="https://suhanesafar.com/Images/manali-main.png"
        url="https://suhanesafar.com/inter-iit-carnival"
      />
      <Navbar />

      <main className="overflow-hidden pt-20">
        {/* Hero */}
        <section className="relative isolate bg-[radial-gradient(circle_at_top_left,_rgba(186,230,253,0.7),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(199,210,254,0.55),_transparent_30%),linear-gradient(180deg,_#e8f3ff_0%,_#f2f7ff_40%,_#fbfdff_100%)]">
          <div className="pointer-events-none absolute inset-0 opacity-60">
            <div className="absolute left-[5%] top-24 h-32 w-32 rounded-full bg-sky-300/30 blur-3xl" />
            <div className="absolute right-[6%] top-40 h-40 w-40 rounded-full bg-indigo-300/30 blur-3xl" />
            <div className="absolute bottom-16 left-[15%] h-28 w-28 rounded-full bg-white/80 blur-3xl" />
          </div>

          <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:px-8 lg:py-20">
            <div className="min-w-0 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/80 bg-white/70 px-4 py-2 text-xs font-semibold text-sky-800 shadow-[0_10px_30px_rgba(14,165,233,0.12)] backdrop-blur sm:text-sm">
                <FaRegSnowflake className="text-sky-500" />
                Winter 2027 flagship experience
              </div>

              <h1 className="mt-6 text-4xl font-black uppercase leading-[0.95] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
                Inter IIT
                <span className="block bg-gradient-to-r from-sky-600 via-indigo-500 to-orange-500 bg-clip-text text-transparent">
                  Carnival 2.0
                </span>
              </h1>

              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-bold text-slate-800 sm:text-xl">
                <span className="inline-flex items-center gap-2">
                  <FaCalendarAlt className="text-sky-600" />
                  {EVENT.dates}
                </span>
                <span className="inline-flex items-center gap-2">
                  <FaMapMarkerAlt className="text-orange-500" />
                  Manali
                </span>
              </p>

              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-700 sm:text-xl sm:leading-8">
                The Inter IIT Carnival is back, bigger and in the snow. Five days of travel, adventure, competitions,
                bonfire nights and campus connections in the mountains of Manali.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={registrationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 via-indigo-600 to-sky-700 px-7 py-4 text-sm font-bold text-white shadow-[0_18px_50px_rgba(37,99,235,0.28)] transition-transform duration-300 hover:-translate-y-1"
                >
                  Register Now
                  <FaArrowRight />
                </a>
                <a
                  href="#itinerary"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/80 px-7 py-4 text-sm font-bold text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur transition-transform duration-300 hover:-translate-y-1"
                >
                  Explore Itinerary
                  <FaRoute />
                </a>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {eventHighlights.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_20px_60px_rgba(148,163,184,0.14)] backdrop-blur"
                  >
                    <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-lg text-sky-700">
                      {item.icon}
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 sm:text-sm">{item.label}</p>
                    <p className="mt-2 text-lg font-bold text-slate-900">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative min-w-0">
              <div className="absolute -left-6 top-10 hidden h-28 w-28 rounded-full border-2 border-dashed border-sky-300 lg:block" />
              <div className="absolute -right-4 bottom-10 hidden h-24 w-24 rounded-full bg-indigo-200/40 blur-2xl lg:block" />

              <div className="relative rounded-[28px] border border-white/70 bg-[linear-gradient(180deg,rgba(12,31,64,0.96),rgba(28,54,103,0.96))] p-3 shadow-[0_28px_90px_rgba(15,23,42,0.35)] sm:rounded-[32px] sm:p-4">
                <div className="relative overflow-hidden rounded-[22px] border border-white/10 text-white sm:rounded-[24px]">
                  <div className="relative">
                    <img
                      src="/Images/manali-main.png"
                      alt="Mall Road, Manali in winter"
                      width="491"
                      height="558"
                      fetchpriority="high"
                      className="h-56 w-full object-cover sm:h-72"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1f40] via-[#0c1f40]/30 to-transparent" />
                    <div className="absolute left-4 top-4 rounded-full border border-white/30 bg-black/30 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur sm:text-xs">
                      Winter 2027
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-200">Suhane Safar</p>
                    <p className="mt-2 text-xl font-black uppercase leading-tight sm:text-2xl">{SLOGAN}</p>

                    <div className="mt-6">
                      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sky-200">Route</p>
                      <p className="mt-3 text-2xl font-black leading-tight text-white sm:text-3xl">
                        Manali
                        <span className="text-sky-300"> • </span>
                        Solang
                        <span className="text-sky-300"> • </span>
                        Sissu
                      </p>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-100 sm:text-xs">Trip Window</p>
                        <p className="mt-2 text-lg font-bold sm:text-2xl">{EVENT.shortDates}</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-100 sm:text-xs">Duration</p>
                        <p className="mt-2 text-lg font-bold sm:text-2xl">5 Days</p>
                      </div>
                    </div>

                    <div className="mt-6 rounded-3xl border border-sky-300/30 bg-gradient-to-r from-sky-400 to-indigo-400 p-5 text-slate-950">
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-900/70">Seats are limited</p>
                      <p className="mt-2 text-2xl font-black sm:text-3xl">Registrations open</p>
                      <p className="mt-2 text-sm font-medium text-slate-900/75">
                        Message us to block your seat. Pricing and details are shared on registration.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2 text-sm text-slate-200 sm:gap-3">
                      <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">Snow</span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">Competitions</span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">Networking</span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">Celebration</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About + destinations */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-[28px] border border-sky-100 bg-white p-6 shadow-[0_20px_70px_rgba(14,165,233,0.09)] sm:rounded-[32px] sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800">
                <FaRegStar />
                What this event is
              </div>
              <h2 className="mt-5 text-2xl font-black text-slate-900 sm:text-4xl">
                A travel-first inter-IIT experience, now in the snow
              </h2>
              <p className="mt-5 text-base leading-7 text-slate-700 sm:text-lg sm:leading-8">
                Inter IIT Carnival is Suhane Safar&apos;s flagship event, bringing students from IITs together for a mix
                of sightseeing, competitions, entertainment and community. For the second edition we are heading to
                Manali in peak winter, with snow days, bonfire nights and a grand closing ceremony.
              </p>
              <div className="mt-8 grid gap-3 sm:gap-4">
                {atmospherePoints.map((point) => (
                  <div key={point} className="flex items-start gap-4 rounded-2xl bg-slate-50 p-4">
                    <div className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-gradient-to-r from-sky-500 to-indigo-400" />
                    <p className="text-base font-medium text-slate-700">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-indigo-100 bg-[linear-gradient(135deg,#eaf4ff_0%,#f1f0ff_48%,#fff6ec_100%)] p-6 shadow-[0_20px_70px_rgba(99,102,241,0.09)] sm:rounded-[32px] sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-indigo-800">
                <FaMapMarkedAlt />
                Around Manali
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {destinations.map((destination, index) => (
                  <div
                    key={destination.title}
                    className="rounded-[24px] border border-white/80 bg-white/80 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)]"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Stop {index + 1}</p>
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-sky-600">
                        <FaRegSnowflake />
                      </div>
                    </div>
                    <h3 className="mt-4 text-xl font-black text-slate-900 sm:text-2xl">{destination.title}</h3>
                    <p className="mt-3 text-base leading-7 text-slate-700">{destination.copy}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Itinerary */}
        <section id="itinerary" className="scroll-mt-24 bg-[linear-gradient(180deg,#fbfdff_0%,#eef5ff_100%)] py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700">
                <FaRoute />
                5 day flow
              </div>
              <h2 className="mt-5 text-3xl font-black text-slate-900 sm:text-5xl">Planned like a proper event, not a filler trip</h2>
              <p className="mt-5 text-base leading-7 text-slate-700 sm:text-lg sm:leading-8">
                A tentative day-by-day plan. Snow and road conditions in January can change things, so the final
                schedule is shared with every registered participant before departure.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:mt-12 sm:gap-6 lg:grid-cols-2">
              {itinerary.map((item, index) => (
                <div
                  key={item.day}
                  className={`rounded-[26px] border p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)] sm:rounded-[30px] sm:p-7 ${
                    index % 2 === 0
                      ? 'border-sky-100 bg-white'
                      : 'border-indigo-100 bg-[linear-gradient(135deg,#ffffff_0%,#f3f2ff_100%)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-full bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white">
                      {item.day}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 sm:text-sm">
                      Winter circuit
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-black text-slate-900 sm:text-2xl">{item.title}</h3>
                  <div className="mt-5 space-y-3">
                    {item.items.map((detail) => (
                      <div key={detail} className="flex gap-3">
                        <div className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-r from-sky-500 to-indigo-400" />
                        <p className="text-base leading-7 text-slate-700">{detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Activities + prizes */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[28px] border border-slate-200 bg-[linear-gradient(135deg,#0f172a_0%,#1e3a5f_58%,#155e75_100%)] p-6 text-white shadow-[0_24px_80px_rgba(15,23,42,0.22)] sm:rounded-[32px] sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-sky-100">
                <FaCameraRetro />
                What participants get
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {activities.map((group) => (
                  <div key={group.title} className="rounded-[24px] border border-white/10 bg-white/5 p-5 backdrop-blur sm:p-6">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl text-sky-200">
                      {group.icon}
                    </div>
                    <h3 className="mt-4 text-xl font-black sm:text-2xl">{group.title}</h3>
                    <div className="mt-4 space-y-3">
                      {group.items.map((activity) => (
                        <div key={activity} className="flex items-start gap-3">
                          <div className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-300" />
                          <p className="text-base leading-7 text-slate-100">{activity}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-sky-100 bg-white p-6 shadow-[0_20px_70px_rgba(14,165,233,0.1)] sm:rounded-[32px] sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800">
                <FaGift />
                Rewards and recognition
              </div>
              <h2 className="mt-5 text-2xl font-black text-slate-900 sm:text-4xl">Exciting prizes, not token giveaways</h2>
              <div className="mt-8 space-y-3 sm:space-y-4">
                {prizes.map((prize, index) => (
                  <div key={prize} className="flex items-center gap-4 rounded-2xl bg-[#f1f7ff] p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 text-lg font-black text-white sm:h-12 sm:w-12">
                      {index + 1}
                    </div>
                    <p className="text-base font-semibold text-slate-800">{prize}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 rounded-[24px] border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center gap-3">
                  <FaMedal className="shrink-0 text-2xl text-orange-500" />
                  <p className="text-lg font-bold text-slate-900">Competitive and celebratory</p>
                </div>
                <p className="mt-3 text-base leading-7 text-slate-700">
                  Represent your campus, compete with students from other IITs and take home memories, medals and new
                  friendships.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="bg-[linear-gradient(180deg,#e9f3ff_0%,#f4f8ff_100%)] py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
              <div className="rounded-[28px] border border-white/80 bg-white/80 p-6 shadow-[0_22px_70px_rgba(14,116,144,0.1)] backdrop-blur sm:rounded-[32px] sm:p-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800">
                  <FaFire />
                  Join the carnival
                </div>
                <h2 className="mt-5 text-2xl font-black text-slate-900 sm:text-4xl">Registration and contact desk</h2>
                <p className="mt-4 text-base leading-7 text-slate-700">
                  Register in one tap, or reach out to any of our coordinators on WhatsApp for questions about pricing,
                  pick-up points and the itinerary.
                </p>

                <div className="mt-8 flex flex-col gap-4">
                  <a
                    href={registrationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-sm font-bold text-white transition-transform duration-300 hover:-translate-y-1"
                  >
                    Register for Carnival 2.0
                    <FaArrowRight />
                  </a>
                  <a
                    href="https://www.instagram.com/suhane__safar/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-4 text-sm font-bold text-slate-900"
                  >
                    <FaInstagram />
                    @suhane__safar
                  </a>
                </div>

                <div className="mt-8 rounded-[24px] bg-slate-50 p-6">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Website</p>
                  <a href="https://suhanesafar.com" className="mt-2 block text-xl font-black text-slate-900">
                    suhanesafar.com
                  </a>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {contacts.map((contact) => (
                  <a
                    key={contact.phone}
                    href={`https://wa.me/${contact.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[26px] border border-white/80 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)] transition-transform duration-300 hover:-translate-y-1 sm:rounded-[30px]"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Coordinator</p>
                        <h3 className="mt-3 text-2xl font-black text-slate-900">{contact.name}</h3>
                      </div>
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-green-100 to-emerald-50 text-green-600">
                        <FaWhatsapp />
                      </div>
                    </div>
                    <p className="mt-5 flex items-center gap-3 text-base font-semibold text-slate-700">
                      <FaPhoneAlt className="text-sky-600" />
                      {contact.phone}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      Tap to open WhatsApp for queries, registrations or coordination.
                    </p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="relative overflow-hidden rounded-[30px] border border-sky-200 bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_45%,#ffedd5_100%)] p-6 shadow-[0_30px_90px_rgba(59,130,246,0.16)] sm:rounded-[36px] sm:p-10">
            <div className="pointer-events-none absolute right-0 top-0 h-44 w-44 rounded-full bg-white/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 left-8 h-40 w-40 rounded-full bg-indigo-200/40 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-800">{SLOGAN}</p>
                <h2 className="mt-4 text-3xl font-black leading-tight text-slate-900 sm:text-5xl">
                  Manali. Snow. 5 days. Students from every IIT.
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-700 sm:text-lg sm:leading-8">
                  Inter IIT Carnival 2.0 runs from {EVENT.dates}. Seats are limited, so register early.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                <a
                  href={registrationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-8 py-4 text-sm font-bold text-white"
                >
                  Register for the Carnival
                  <FaArrowRight />
                </a>
                <a
                  href="https://www.instagram.com/suhane__safar/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/80 px-8 py-4 text-sm font-bold text-slate-900"
                >
                  Follow Updates
                  <FaInstagram />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default InterIITCarnival;
