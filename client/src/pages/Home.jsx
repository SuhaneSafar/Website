import React from "react";
import Navbar from "../components/Navbar";
import HeroSection from "../components/HeroSection";
import UpcomingAdventures from "../components/UpcomingAdventures";
import CommunityTrips from "../components/CommunityTrips";
import CommunityTreks from "../components/CommunityTreks";
import Amenities from "../components/Amenities";
import WhyChooseUs from "../components/WhyChooseUs";
import Reviews from "../components/Reviews";
import Footer from "../components/Footer";
import TeamMembers from "../components/TeamMmebers";
import MetaData from "../container/MetaData";
import { FaWhatsapp } from "react-icons/fa";

const Home = () => {
  return (
  <div className="cursor-default">
    <MetaData
      title="Suhane Safar - Travel More, Worry Less | Adventure Travel Community"
      description="Travel More - Worry Less. Join India's fastest-growing youth travel community. Adventure trips, community treks, and unforgettable experiences in Manali, Shimla, Udaipur, and more. Built by IIT Roorkee students."
      keywords="travel community, adventure trips, youth travel, trekking, Manali, Shimla, Udaipur, Dharamshala, Kareri Lake, IIT Roorkee, student travel, group trips, solo travel, female safety, travel India, Raipur"
      image="https://suhanesafar.com/Images/hero-bg.jpg"
      url="https://suhanesafar.com/"
    />
    <Navbar />
    <HeroSection />
    <UpcomingAdventures />
    <CommunityTrips />
    <CommunityTreks />
    <Amenities />
    <WhyChooseUs />
    <Reviews />
    <TeamMembers />
    <Footer />

    {/* WhatsApp Button */}
    <a
      href="https://wa.me/917747906173"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-4 sm:right-8 sm:bottom-8 z-[1000] flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_4px_12px_rgba(0,0,0,0.2)] transition-all duration-300 hover:scale-110 hover:bg-[#128C7E]"
    >
      <FaWhatsapp className="h-8 w-8 sm:h-10 sm:w-10" />
    </a>
  </div>
  );
};

export default Home;
