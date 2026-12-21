import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaCameraRetro,
  FaCheck,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaCompass,
  FaEdit,
  FaFire,
  FaGift,
  FaGraduationCap,
  FaInstagram,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaMedal,
  FaMusic,
  FaPhoneAlt,
  FaPlay,
  FaPlus,
  FaRegCopy,
  FaRegSnowflake,
  FaRoute,
  FaRupeeSign,
  FaTimes,
  FaTrash,
  FaTrophy,
  FaUsers,
  FaVideo,
  FaWhatsapp,
} from 'react-icons/fa';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MetaData from '../container/MetaData';
import { SLOGAN } from '../utils/siteInfo';
import { useRegistration } from '../context/RegistrationContext';
import { supabase } from '../supabaseClient';
import {
  fetchCarnivalMemories,
  addCarnivalMemory,
  updateCarnivalMemory,
  deleteCarnivalMemory,
  fetchRecentCarnivalRegistrations,
  checkCarnivalPopupIpSeen,
  markCarnivalPopupIpSeen,
  classifyInstituteCategory,
  normalizeInstituteDisplayName,
} from '../api/events';
import {
  ACCEPTED_IMAGE_FORMATS,
  ACCEPTED_MEDIA_FORMATS,
  getBrowserSafeImageUrl,
  isVideoFile,
  uploadMediaToCloudinary,
  validateImageFile,
} from '../api/cloudinary';

const CARNIVAL_STORAGE_KEY = 'carnival_last_registration';
const CARNIVAL_POPUP_SEEN_KEY = 'carnival_recent_popup_seen_v1';
const CARNIVAL_POPUP_IP_HASH_KEY = 'carnival_recent_popup_ip_hash_v1';
const CARNIVAL_POPUP_COOKIE = 'carnival_recent_seen=1';

const hasLocalPopupSeen = () => {
  try {
    if (localStorage.getItem(CARNIVAL_POPUP_SEEN_KEY) === '1') return true;
  } catch {
    // Ignore storage access errors
  }
  try {
    if (typeof document !== 'undefined' && document.cookie.includes(CARNIVAL_POPUP_COOKIE)) {
      return true;
    }
  } catch {
    // Ignore cookie access errors
  }
  return false;
};

const saveLocalPopupSeen = (ipHash = null) => {
  try {
    localStorage.setItem(CARNIVAL_POPUP_SEEN_KEY, '1');
    if (ipHash) localStorage.setItem(CARNIVAL_POPUP_IP_HASH_KEY, ipHash);
  } catch {
    // Ignore storage errors
  }
  try {
    if (typeof document !== 'undefined') {
      document.cookie = `${CARNIVAL_POPUP_COOKIE}; path=/; max-age=2592000; SameSite=Lax`;
    }
  } catch {
    // Ignore cookie errors
  }
};

const resolveVisitorIpHash = async () => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 1600) : null;

  try {
    const res = await fetch('https://api.ipify.org?format=json', {
      signal: controller?.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    const ip = String(json?.ip || '').trim();
    if (!ip) return null;

    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(`carnival-2027:${ip}`);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return ip;
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

const formatRelativeJoinTime = (dateStr) => {
  if (!dateStr) return 'Recently';
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return 'Recently';
  const diffMin = Math.max(0, Math.floor((Date.now() - parsed) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
};

const getStudentInitials = (name = '') => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
};

const EVENT = {
  name: 'Adventure Carnival 2.0 – Manali 2027',
  shortName: 'Inter IIT Carnival 2.0',
  dates: '22–26 Jan 2027',
  travelSchedule: '22 Jan Departure (IIT Delhi) • 23 Jan Manali Arrival',
  deadline: '1st January 2027',
  place: 'Manali, Himachal Pradesh',
  packagePrice: '7,500',
  alumniPrice: '8,000',
  pickupPoints: 'IIT Delhi, IIT Roorkee & Chandigarh',
  seatLimit: 'Only 20 seats / campus',
  eligibility: 'IIT, NIT, IIIT, IIM, Other Colleges & Alumni',
};

const CARNIVAL_TRIP_DATA = {
  id: '00000000-0000-0000-0000-000000000000',
  type: 'inter_iit_2.0',
  title: 'Inter IIT Carnival 2.0',
  price: '7500',
  alumniPrice: '8000',
  pickupDrop: 'IIT Delhi | IIT Roorkee | Chandigarh',
  duration: '5 Days',
  startDate: '2027-01-22',
  endDate: '2027-01-26',
};

const eventHighlights = [
  {
    label: 'Package Cost',
    value: `₹${EVENT.packagePrice} Students • ₹${EVENT.alumniPrice} Alumni`,
    icon: <FaRupeeSign />,
  },
  {
    label: 'Dates & Travel',
    value: '22 Jan Dep. (IIT Delhi) → 23 Jan Manali Arrival (Till 26 Jan)',
    icon: <FaCalendarAlt />,
  },
  { label: 'Pickup Points', value: EVENT.pickupPoints, icon: <FaBus /> },
  { label: 'Eligibility & Limit', value: `${EVENT.eligibility} • ${EVENT.seatLimit}`, icon: <FaGraduationCap /> },
];

const specialNights = [
  { title: 'Candlelight Dinner', desc: 'A magical evening under the stars', icon: '🕯️' },
  { title: 'Bonfire Night', desc: 'Warm vibes, stories & new friendships', icon: '🔥' },
  { title: 'Jamming Night', desc: 'Music, singing & unlimited fun', icon: '🎸' },
  { title: 'DJ Night', desc: 'Dance, music & non-stop party', icon: '🎧' },
];

const manaliSpots = [
  'Old Manali',
  'Mall Road',
  'Manu Temple',
  'Solang Valley',
  'Atal Tunnel',
  'Sissu / Koksar',
  'Kullu & Kasol',
  'Anjani Mahadev',
  'Hadimba Temple',
  'Beas River & Cafes',
  'Manikaran Gurudwara',
];

const itinerary = [
  {
    day: '22 Jan · Departure',
    title: 'Departure from IIT Delhi',
    items: [
      '22 January departure from IIT Delhi',
      'En-route pickups from IIT Roorkee & Chandigarh',
      'Overnight journey towards Manali with co-travelers',
    ],
  },
  {
    day: 'Day 1 · 23 Jan',
    title: 'Manali Arrival & Check-in',
    items: [
      '23 January arrival in Manali and hotel check-in',
      'Rest and freshen up after the overnight mountain journey',
      'Evening bonfire night, ice-breakers & squad formation',
    ],
  },
  {
    day: 'Day 2 · 24 Jan',
    title: 'Solang Valley Snow Day',
    items: [
      'Full day at Solang Valley & Anjani Mahadev',
      'Squad & Solo snow games and team challenges',
      'Evening open mic, jamming & music night',
    ],
  },
  {
    day: 'Day 3 · 25 Jan',
    title: 'Atal Tunnel, Sissu & Local Manali',
    items: [
      'Drive through Atal Tunnel to Sissu / Koksar (weather permitting) & Hadimba / Manu Temple',
      'Old Manali cafes, Mall Road & cultural competitions',
      'Candlelight dinner, DJ night & prize distribution',
    ],
  },
  {
    day: 'Day 4 · 26 Jan',
    title: 'Kullu / Kasol / Manikaran & Return',
    items: [
      'Breakfast & check-out from Manali',
      'En-route visit to Kullu, Kasol & Manikaran Gurudwara',
      'Journey back home with new campus friends',
    ],
  },
];

const gameGroups = [
  {
    title: 'Squad / Group Games',
    icon: <FaUsers />,
    items: [
      'Volleyball',
      'Group Dance',
      'Couple Dance',
      'Musical Chair',
      'Cup Stacking',
      'Human-Tic-Tac-Toe',
      'Head, Shoulder, Knee & Toe',
    ],
  },
  {
    title: 'Solo Games',
    icon: <FaCompass />,
    items: [
      'Singing',
      'Dancing',
      'Open Mic',
      'Push-Up',
      'Fashion Show',
      'Drawing & Sketching',
    ],
  },
];

const rewards = [
  { title: '50K Prize Pool', desc: 'Cash prizes & winner rewards' },
  { title: 'Winner Trophy', desc: 'Overall champions trophy' },
  { title: 'Medals', desc: 'For top performers' },
  { title: 'Carnival T-Shirts', desc: 'Exclusive Edition 2.0 tee' },
  { title: 'Certificates', desc: 'Participation certificates for all' },
  { title: 'Goodies & Gifts', desc: 'Surprise prizes & giveaways' },
];

const contacts = [
  { name: 'Sutikshan', phone: '+91 93404 58478' },
  { name: 'Ronny', phone: '+91 77479 06173' },
  { name: 'Himanshu', phone: '+91 90797 65817' },
];

const readStoredRegistration = () => {
  try {
    const raw = localStorage.getItem(CARNIVAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const findNightMemory = (memoriesList, nightTitle) => {
  const target = nightTitle.trim().toLowerCase();
  return memoriesList.find((m) => {
    if (m.media_type === 'video' || !m.src) return false;
    const cap = (m.caption || '').trim().toLowerCase();
    return (
      cap === target ||
      cap.startsWith(`${target} —`) ||
      cap.startsWith(`${target} -`) ||
      cap.startsWith(`${target}:`)
    );
  });
};

const InterIITCarnival = () => {
  const { openRegistrationModal } = useRegistration();
  const [memories, setMemories] = useState([]);
  const [memoriesLoading, setMemoriesLoading] = useState(true);
  const [memoryFilter, setMemoryFilter] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Admin memory modal state (supports Add + Edit + Special Night card images)
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState(null);
  const [targetNightTitle, setTargetNightTitle] = useState(null);
  const [memoryFiles, setMemoryFiles] = useState([]);
  const [memoryType, setMemoryType] = useState('photo');
  const [memoryCaption, setMemoryCaption] = useState('');
  const [isSavingMemory, setIsSavingMemory] = useState(false);
  const [deletingMemoryId, setDeletingMemoryId] = useState(null);

  // Last registration small summary card
  const [lastRegistration, setLastRegistration] = useState(readStoredRegistration);
  const [copiedRegCode, setCopiedRegCode] = useState(false);

  // Floating quick-register CTA widget visibility
  const [showFloatingRegister, setShowFloatingRegister] = useState(false);
  const [dismissedFloatingRegister, setDismissedFloatingRegister] = useState(false);

  // Smart first-visit recent registrations popup (shown once per visitor / IP)
  const [recentStudents, setRecentStudents] = useState([]);
  const [showRecentPopup, setShowRecentPopup] = useState(false);
  const [isRecentPopupPaused, setIsRecentPopupPaused] = useState(false);
  const [brokenAvatarIds, setBrokenAvatarIds] = useState({});

  const loadMemories = async () => {
    setMemoriesLoading(true);
    const { memories: dbMemories } = await fetchCarnivalMemories();
    setMemories(Array.isArray(dbMemories) ? dbMemories : []);
    setMemoriesLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAdmin(!!session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(!!session);
    });

    const handleRegUpdated = (event) => {
      setLastRegistration(event?.detail || readStoredRegistration());
    };
    window.addEventListener('carnival-registration-updated', handleRegUpdated);

    const handleScroll = () => {
      setShowFloatingRegister(window.scrollY > 360);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    let cancelled = false;
    let showTimer = null;

    const initRecentRegistrationsPopup = async () => {
      if (hasLocalPopupSeen()) return;

      const [ipHash, recentResult] = await Promise.all([
        resolveVisitorIpHash(),
        fetchRecentCarnivalRegistrations(2),
      ]);

      if (cancelled) return;

      if (ipHash) {
        try {
          if (localStorage.getItem(CARNIVAL_POPUP_IP_HASH_KEY) === ipHash) {
            saveLocalPopupSeen(ipHash);
            return;
          }
        } catch {
          // Ignore storage error
        }
        const alreadySeenOnIp = await checkCarnivalPopupIpSeen(ipHash);
        if (cancelled) return;
        if (alreadySeenOnIp) {
          saveLocalPopupSeen(ipHash);
          return;
        }
      }

      const students = Array.isArray(recentResult?.students) ? recentResult.students : [];
      if (students.length === 0) return;

      showTimer = setTimeout(() => {
        if (cancelled) return;
        setRecentStudents(students);
        setShowRecentPopup(true);
        saveLocalPopupSeen(ipHash);
        markCarnivalPopupIpSeen(ipHash);
      }, 850);
    };

    initRecentRegistrationsPopup();
    loadMemories();
    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
      subscription.unsubscribe();
      window.removeEventListener('carnival-registration-updated', handleRegUpdated);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!showRecentPopup || isRecentPopupPaused) return undefined;
    const hideTimer = setTimeout(() => {
      setShowRecentPopup(false);
    }, 15000);
    return () => clearTimeout(hideTimer);
  }, [showRecentPopup, isRecentPopupPaused]);

  const filteredMemories = memories.filter((item) => {
    if (memoryFilter === 'all') return true;
    return item.media_type === memoryFilter;
  });

  useEffect(() => {
    if (lightboxIndex === null) return;
    if (filteredMemories.length === 0) {
      setLightboxIndex(null);
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filteredMemories.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredMemories.length) % filteredMemories.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredMemories.length]);

  const handleRegisterClick = () => {
    openRegistrationModal(CARNIVAL_TRIP_DATA);
  };

  const openAddMemoryModal = () => {
    setTargetNightTitle(null);
    setEditingMemory(null);
    setMemoryFiles([]);
    setMemoryType('photo');
    setMemoryCaption('');
    setIsMemoryModalOpen(true);
  };

  const openEditMemoryModal = (e, item) => {
    e.stopPropagation();
    setTargetNightTitle(null);
    setEditingMemory(item);
    setMemoryFiles([]);
    setMemoryType(item.media_type || 'photo');
    setMemoryCaption(item.caption || '');
    setIsMemoryModalOpen(true);
  };

  const openNightImageModal = (e, night, existingMemory = null) => {
    e.stopPropagation();
    setTargetNightTitle(night.title);
    setEditingMemory(existingMemory || null);
    setMemoryFiles([]);
    setMemoryType('photo');
    setMemoryCaption(night.title);
    setIsMemoryModalOpen(true);
  };

  const closeMemoryModal = () => {
    if (isSavingMemory) return;
    setIsMemoryModalOpen(false);
    setTargetNightTitle(null);
    setEditingMemory(null);
    setMemoryFiles([]);
    setMemoryCaption('');
  };

  const openLightboxForMemory = (memory) => {
    if (!memory) return;
    const filteredIdx = filteredMemories.findIndex((m) => m.id === memory.id);
    if (filteredIdx !== -1) {
      setLightboxIndex(filteredIdx);
      return;
    }
    const allIdx = memories.findIndex((m) => m.id === memory.id);
    if (allIdx !== -1) {
      setMemoryFilter('all');
      setLightboxIndex(allIdx);
    }
  };

  const handleMemorySubmit = async (e) => {
    e.preventDefault();
    if (isSavingMemory) return;

    if (targetNightTitle) {
      if (!memoryFiles[0]) {
        toast.error(`Please choose an image for ${targetNightTitle}`);
        return;
      }
      const { valid, error } = validateImageFile(memoryFiles[0], {
        maxMb: 15,
        label: `${targetNightTitle} image`,
      });
      if (!valid) {
        toast.error(error);
        return;
      }
    } else if (!editingMemory && memoryFiles.length === 0) {
      toast.error('Please choose photo(s) or video(s) to upload');
      return;
    }

    setIsSavingMemory(true);
    const loadingToast = toast.loading(editingMemory ? 'Updating memory...' : 'Uploading memory...');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Admin session expired. Please log in again.', { id: loadingToast });
        return;
      }

      if (targetNightTitle) {
        const uploaded = await uploadMediaToCloudinary(memoryFiles[0], 'carnival_memories');
        const payload = {
          media_type: 'photo',
          src: uploaded.url,
          caption: targetNightTitle,
        };
        const { error } = editingMemory
          ? await updateCarnivalMemory(editingMemory.id, payload)
          : await addCarnivalMemory(payload);
        if (error) throw new Error(error);
        toast.success(`${targetNightTitle} image saved to memories!`, { id: loadingToast });
      } else if (editingMemory) {
        let finalUrl = editingMemory.src;
        let finalType = memoryType;

        if (memoryFiles[0]) {
          const uploaded = await uploadMediaToCloudinary(memoryFiles[0], 'carnival_memories');
          finalUrl = uploaded.url;
          finalType = uploaded.mediaType || memoryType;
        }

        const { error } = await updateCarnivalMemory(editingMemory.id, {
          media_type: finalType,
          src: finalUrl,
          caption: memoryCaption.trim() || 'Carnival Memory',
        });
        if (error) throw new Error(error);
        toast.success('Memory updated!', { id: loadingToast });
      } else {
        for (let i = 0; i < memoryFiles.length; i += 1) {
          toast.loading(`Uploading ${i + 1}/${memoryFiles.length}...`, { id: loadingToast });
          const uploaded = await uploadMediaToCloudinary(memoryFiles[i], 'carnival_memories');
          const { error } = await addCarnivalMemory({
            media_type: uploaded.mediaType || memoryType,
            src: uploaded.url,
            caption: memoryCaption.trim() || `Carnival Memory ${i + 1}`,
          });
          if (error) throw new Error(error);
        }
        toast.success(
          memoryFiles.length > 1 ? `${memoryFiles.length} memories added!` : 'Memory added!',
          { id: loadingToast }
        );
      }

      closeMemoryModal();
      loadMemories();
    } catch (err) {
      toast.error(`Failed: ${err.message}`, { id: loadingToast });
    } finally {
      setIsSavingMemory(false);
    }
  };

  const handleDeleteMemory = async (e, id) => {
    e.stopPropagation();
    if (deletingMemoryId === id) return;
    if (!window.confirm('Delete this memory?')) return;

    setDeletingMemoryId(id);
    const loadingToast = toast.loading('Deleting...');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Admin session expired. Please log in again.', { id: loadingToast });
        return;
      }

      const { error } = await deleteCarnivalMemory(id);
      if (error) {
        toast.error('Failed to delete: ' + error, { id: loadingToast });
      } else {
        toast.success('Deleted', { id: loadingToast });
        setMemories((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingMemoryId(null);
    }
  };

  const handleDismissRegistrationCard = () => {
    try {
      localStorage.removeItem(CARNIVAL_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setLastRegistration(null);
  };

  const activeMemory = lightboxIndex !== null ? filteredMemories[lightboxIndex] : null;

  return (
    <div className="min-h-screen bg-[#f4f8ff] text-slate-900">
      <MetaData
        title="Adventure Carnival 2.0 – Manali 2027 | Inter IIT | Suhane Safar"
        description="Adventure Carnival 2.0 in Manali (22 Jan departure from IIT Delhi, 23 Jan Manali arrival, till 26 Jan 2027) at ₹7,500 (Students) and ₹8,000 (Alumni). Open for IIT, NIT, IIIT, IIM, Other Colleges & Alumni."
        keywords="Inter IIT Carnival 2.0, Adventure Carnival 2.0, Suhane Safar, Manali 2027, IIT NIT IIIT IIM Alumni"
        image="https://suhanesafar.com/Images/manali-main.png"
        url="https://suhanesafar.com/inter-iit-carnival"
      />
      <Navbar />

      <main className="overflow-hidden pt-20">
        {/* Compact Hero */}
        <section className="relative isolate bg-[radial-gradient(circle_at_top_left,_rgba(186,230,253,0.7),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(199,210,254,0.55),_transparent_30%),linear-gradient(180deg,_#e8f3ff_0%,_#f2f7ff_45%,_#fbfdff_100%)]">
          <div className="relative mx-auto grid max-w-7xl gap-6 px-3 py-6 sm:px-6 sm:py-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-8 lg:py-12 items-start">
            <div className="min-w-0">
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-sky-300/80 bg-white/80 px-3 py-1 text-[11px] font-semibold text-sky-800 shadow-sm sm:text-xs">
                <FaRegSnowflake className="text-sky-500" />
                <span>Limited Seats • 20 / Campus • 50K Prize Worth</span>
              </div>

              <h1 className="mt-3 text-2xl font-black uppercase leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Adventure Carnival 2.0
                <span className="block bg-gradient-to-r from-sky-600 via-indigo-500 to-blue-700 bg-clip-text text-transparent">
                  Manali 2027
                </span>
              </h1>

              <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-slate-700 sm:text-sm sm:leading-6">
                22 Jan departure from IIT Delhi &bull; 23 Jan Manali arrival. Snow adventures, special nights, squad &amp; solo games across Manali, Solang &amp; Atal Tunnel — ₹7,500 (Students) &bull; ₹8,000 (Alumni).
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRegisterClick}
                  className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-5 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-black text-white shadow-[0_10px_28px_-6px_rgba(2,132,199,0.7)] ring-2 ring-sky-300/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-6px_rgba(37,99,235,0.85)] active:scale-[0.98] cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-carnival-shine"
                  />
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-85" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                  </span>
                  <span className="relative">Register Now</span>

                  <FaArrowRight size={12} className="relative transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <a
                  href="#itinerary"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/90 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 shadow-sm hover:bg-white"
                >
                  Itinerary
                  <FaRoute size={12} />
                </a>
                <a
                  href="#carnival-memories"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-4 py-2.5 text-xs sm:text-sm font-bold text-sky-800 hover:bg-sky-100"
                >
                  Memories
                  <FaCameraRetro size={12} />
                </a>
              </div>

              {/* 2-col mobile grid of single-source key event details */}
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
                {eventHighlights.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/90 bg-white/80 p-3 sm:p-4 shadow-sm"
                  >
                    <div className="mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sm text-sky-700">
                      {item.icon}
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs font-bold text-slate-900 sm:text-sm leading-snug">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Small Card of Registration Details after user registers */}
              {lastRegistration && (
                <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50/95 p-3.5 sm:p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FaCheckCircle className="text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-xs font-black text-emerald-900 sm:text-sm">
                          Your Registration Submitted
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          Status: <span className="font-bold uppercase">{lastRegistration.payment_status || 'pending'}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDismissRegistrationCard}
                      className="text-emerald-700 hover:text-emerald-950 p-1"
                      title="Dismiss"
                    >
                      <FaTimes size={13} />
                    </button>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-white/80 p-2.5 text-[11px] sm:text-xs border border-emerald-200/70">
                    <div className="col-span-2 flex items-center justify-between border-b border-emerald-100 pb-1.5">
                      <span className="text-slate-500 font-semibold">Reg ID:</span>
                      <span className="inline-flex items-center gap-1.5 font-mono font-black text-sky-700">
                        {lastRegistration.registration_code}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(lastRegistration.registration_code || '');
                            setCopiedRegCode(true);
                            toast.success('Registration ID copied!');
                            setTimeout(() => setCopiedRegCode(false), 1800);
                          }}
                          className="text-slate-500 hover:text-sky-700"
                          title="Copy Registration ID"
                        >
                          {copiedRegCode ? <FaCheck className="text-emerald-600" size={11} /> : <FaRegCopy size={11} />}
                        </button>
                      </span>
                    </div>
                    <div className="truncate text-slate-600">
                      Name: <span className="font-semibold text-slate-900">{lastRegistration.name}</span>
                    </div>
                    <div className="truncate text-slate-600">
                      Pickup: <span className="font-semibold text-slate-900">{lastRegistration.pickup_drop}</span>
                    </div>
                    <div className="truncate text-slate-600">
                      Campus: <span className="font-semibold text-slate-900">{lastRegistration.campus_name || lastRegistration.institution}</span>
                    </div>
                    <div className="truncate text-slate-600">
                      Txn: <span className="font-mono font-semibold text-slate-900">{lastRegistration.transaction_no}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Compact Right Visual Card (no redundant date/price spam) */}
            <div className="relative min-w-0">
              <div className="rounded-2xl border border-white/70 bg-[linear-gradient(180deg,rgba(12,31,64,0.96),rgba(28,54,103,0.96))] p-2.5 shadow-xl sm:rounded-3xl sm:p-3">
                <div className="overflow-hidden rounded-xl border border-white/10 text-white sm:rounded-2xl">
                  <div className="relative">
                    <img
                      src="/Images/manali-main.png"
                      alt="Manali Winter Carnival"
                      width="491"
                      height="558"
                      fetchpriority="high"
                      className="h-44 w-full object-cover sm:h-56"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1f40] via-[#0c1f40]/30 to-transparent" />
                    <div className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                      {SLOGAN}
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-300">Circuit</p>
                      <p className="mt-1 text-base font-black text-white sm:text-xl">
                        Manali • Solang • Atal Tunnel • Sissu • Kasol
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleRegisterClick}
                      className="group relative w-full overflow-hidden rounded-xl border border-sky-200/50 bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 p-3.5 text-left text-slate-950 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-carnival-shine"
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-900/80">
                          22 Jan IIT Delhi Dep. &bull; 23 Jan Manali Arrival
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          Join <FaArrowRight size={8} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                      <p className="relative mt-0.5 text-lg font-black sm:text-xl">Registrations Open</p>
                      <p className="relative mt-0.5 text-xs font-medium text-slate-900/85">
                        ₹7,500 Students &bull; ₹8,000 Alumni &bull; Book with ₹2,000 advance
                      </p>
                    </button>

                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-200">
                      {['Snow Games', 'Special Nights', '11+ Spots', 'Inter-Campus'].map((tag) => (
                        <span key={tag} className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Special Nights + Must-Visit Manali Spots */}
        <section className="mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
          {/* Special Nights */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Evenings &amp; Party</p>
                <h2 className="text-xl font-black text-slate-900 sm:text-2xl">Special Nights</h2>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {specialNights.map((night) => {
                const nightMemory = findNightMemory(memories, night.title);
                return (
                  <div
                    key={night.title}
                    onClick={() => nightMemory && openLightboxForMemory(nightMemory)}
                    className={`group relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-slate-900 via-sky-950 to-indigo-950 p-3.5 sm:p-4 text-white shadow-md min-h-[150px] sm:min-h-[185px] flex flex-col justify-between ${nightMemory ? 'cursor-pointer' : ''
                      }`}
                  >
                    {nightMemory?.src && (
                      <>
                        <img
                          src={getBrowserSafeImageUrl(nightMemory.src, { width: 600 })}
                          alt={night.title}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/20" />
                      </>
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <span className="text-xl sm:text-2xl drop-shadow">{night.icon}</span>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => openNightImageModal(e, night, nightMemory)}
                            className="inline-flex items-center gap-1 rounded-full bg-slate-900/85 hover:bg-sky-600 px-2 py-1 sm:px-2.5 text-[10px] sm:text-xs font-bold text-white border border-white/15 shadow backdrop-blur-sm transition-colors"
                            title={nightMemory ? `Change ${night.title} image` : `Add ${night.title} image`}
                          >
                            {nightMemory ? <FaEdit size={10} /> : <FaCameraRetro size={10} />}
                            <span>{nightMemory ? 'Change' : 'Add Image'}</span>
                          </button>
                          {nightMemory && (
                            <button
                              type="button"
                              disabled={deletingMemoryId === nightMemory.id}
                              onClick={(e) => handleDeleteMemory(e, nightMemory.id)}
                              className="rounded-full bg-red-600/90 hover:bg-red-500 p-1.5 text-white shadow disabled:opacity-50"
                              title={`Remove ${night.title} image`}
                            >
                              <FaTrash size={10} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="relative z-10 mt-6">
                      <h3 className="text-xs sm:text-base font-extrabold text-white leading-snug drop-shadow-sm">
                        {night.title}
                      </h3>
                      <p className="mt-1 text-[11px] sm:text-xs text-sky-100/90 leading-relaxed drop-shadow-sm">
                        {night.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Must-Visit Manali Spots */}
          <div className="rounded-2xl border border-sky-100 bg-white p-4 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <FaMapMarkedAlt className="text-sky-600" />
              <h2 className="text-lg font-black text-slate-900 sm:text-2xl">Must-Visit Manali Spots</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {manaliSpots.map((spot, idx) => (
                <div
                  key={spot}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-[#f4f8ff] px-2.5 py-2 sm:px-3 sm:py-2.5"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 truncate">{spot}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Compact 5-Day Itinerary */}
        <section id="itinerary" className="scroll-mt-24 bg-[linear-gradient(180deg,#fbfdff_0%,#eef5ff_100%)] py-8 sm:py-10">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="mb-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">5-Day Flow</p>
              <h2 className="text-xl font-black text-slate-900 sm:text-2xl">Itinerary Overview</h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {itinerary.map((item) => (
                <div
                  key={item.day}
                  className="rounded-2xl border border-sky-100 bg-white p-3 sm:p-4 shadow-sm"
                >
                  <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {item.day}
                  </span>
                  <h3 className="mt-2 text-xs sm:text-base font-black text-slate-900 leading-snug">{item.title}</h3>
                  <ul className="mt-2 space-y-1">
                    {item.items.map((detail) => (
                      <li key={detail} className="flex items-start gap-1.5 text-[11px] sm:text-xs text-slate-600 leading-snug">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Games (Squad vs Solo) + 50K Rewards */}
        <section className="mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Games */}
            <div className="rounded-2xl bg-[linear-gradient(135deg,#0f172a_0%,#1e3a5f_58%,#155e75_100%)] p-4 sm:p-5 text-white shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <FaTrophy className="text-sky-300" />
                <h2 className="text-lg font-black sm:text-2xl">Carnival Games</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {gameGroups.map((group) => (
                  <div key={group.title} className="rounded-xl border border-white/10 bg-white/5 p-3 sm:p-4">
                    <div className="flex items-center gap-1.5 text-sky-300 text-xs sm:text-sm font-bold mb-2">
                      {group.icon}
                      <span>{group.title}</span>
                    </div>
                    <ul className="space-y-1">
                      {group.items.map((game) => (
                        <li key={game} className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-100">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" />
                          <span>{game}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* 50K Rewards */}
            <div className="rounded-2xl border border-sky-100 bg-white p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <FaGift className="text-sky-600" />
                  <h2 className="text-lg font-black text-slate-900 sm:text-2xl">50K Prize Worth</h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                  <FaMedal /> Rewards
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {rewards.map((reward) => (
                  <div key={reward.title} className="rounded-xl bg-[#f1f7ff] p-3 border border-sky-100">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900">{reward.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">{reward.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Memories from Last Year's Carnival (Supabase-backed + Admin Panel) */}
        <section id="carnival-memories" className="mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Throwback Gallery</p>
              <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
                Memories from Last Year&apos;s Carnival
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'All' },
                { key: 'photo', label: 'Photos' },
                { key: 'video', label: 'Videos / Reels' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMemoryFilter(tab.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${memoryFilter === tab.key
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddMemoryModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
                >
                  <FaPlus size={10} /> Add Memory
                </button>
              )}
            </div>
          </div>

          {memoriesLoading ? (
            <div className="mt-6 flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-500 border-t-transparent" />
            </div>
          ) : filteredMemories.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-center">
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                {isAdmin
                  ? 'No memories in the carnival_memories table yet. Use "Add Memory" to upload photos or videos/reels.'
                  : 'Carnival memories (photos & reels) will be available here soon.'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddMemoryModal}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-bold text-white"
                >
                  <FaPlus size={11} /> Upload First Memory
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {filteredMemories.map((item, idx) => (
                <div
                  key={item.id || idx}
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {item.media_type === 'video' ? (
                    <>
                      <video
                        src={item.src}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover opacity-90"
                      />
                      <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white">
                        <FaPlay size={10} />
                      </div>
                    </>
                  ) : (
                    <img
                      src={getBrowserSafeImageUrl(item.src, { width: 500 })}
                      alt={item.caption || 'Carnival memory'}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}

                  {isAdmin && (
                    <div className="absolute left-2 top-2 z-20 flex gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => openEditMemoryModal(e, item)}
                        className="rounded-full bg-slate-900/85 p-1.5 text-sky-300 shadow hover:bg-slate-800"
                        title="Edit memory"
                      >
                        <FaEdit size={11} />
                      </button>
                      <button
                        type="button"
                        disabled={deletingMemoryId === item.id}
                        onClick={(e) => handleDeleteMemory(e, item.id)}
                        className="rounded-full bg-red-600/90 p-1.5 text-white shadow hover:bg-red-500 disabled:opacity-50"
                        title="Delete memory"
                      >
                        <FaTrash size={11} />
                      </button>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5 sm:p-3">
                    <p className="line-clamp-2 text-[11px] font-semibold text-white sm:text-xs">
                      {item.caption}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Compact Contact & Register Desk */}
        <section className="bg-[linear-gradient(180deg,#e9f3ff_0%,#f4f8ff_100%)] py-8 sm:py-10">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="rounded-2xl border border-white/90 bg-white/90 p-4 sm:p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
                    <FaFire />
                    Join Adventure Carnival 2.0
                  </div>
                  <h2 className="mt-3 text-lg font-black text-slate-900 sm:text-2xl">
                    Registration &amp; Contact Desk
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Tap below to book your seat or connect with coordinators on WhatsApp.
                  </p>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleRegisterClick}
                    className="group relative flex-1 inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 px-4 py-3 text-xs sm:text-sm font-black text-white shadow-lg ring-1 ring-sky-400/50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-carnival-shine"
                    />
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-85" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                    </span>
                    <span className="relative">Register Now</span>
                    <FaArrowRight size={12} className="relative transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                  <a
                    href="https://www.instagram.com/interiit_adventure_carnival/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs sm:text-sm font-bold text-slate-900 hover:bg-slate-50"
                  >
                    <FaInstagram className="text-pink-600" />
                    @interiit_adventure_carnival
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {contacts.map((contact) => (
                  <a
                    key={contact.phone}
                    href={`https://wa.me/${contact.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl border border-white/90 bg-white p-3.5 sm:p-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">WhatsApp</p>
                        <h3 className="mt-1 text-sm sm:text-base font-black text-slate-900">{contact.name}</h3>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-600">
                        <FaWhatsapp size={14} />
                      </div>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-slate-700 break-all">
                      <FaPhoneAlt className="text-sky-600 shrink-0" size={10} />
                      <span>{contact.phone}</span>
                    </p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Smart First-Visit Recent Registrations Popup (Last 2 Students) */}
      {showRecentPopup && recentStudents.length > 0 && !activeMemory && !isMemoryModalOpen && (
        <aside
          aria-label="Recently registered Carnival students"
          onMouseEnter={() => setIsRecentPopupPaused(true)}
          onMouseLeave={() => setIsRecentPopupPaused(false)}
          className="fixed bottom-3 left-3 right-3 sm:right-auto sm:bottom-5 sm:left-5 sm:w-[350px] z-40 rounded-2xl border border-sky-400/35 bg-slate-950/95 p-3.5 text-white shadow-[0_18px_42px_-10px_rgba(2,132,199,0.6)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Recently Registered
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRecentPopup(false)}
              className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Close recent registrations popup"
            >
              <FaTimes size={12} />
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            {recentStudents.slice(0, 2).map((student, idx) => {
              const avatarKey = student.id || idx;
              const hasValidPhoto = Boolean(student.passport_photo) && !brokenAvatarIds[avatarKey];
              const categoryBadge =
                classifyInstituteCategory(student.institution) ||
                classifyInstituteCategory(student.campus_name);
              const instituteDisplay =
                normalizeInstituteDisplayName(student.institution, student.campus_name) ||
                'Campus Student';

              return (
                <div
                  key={avatarKey}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2"
                >
                  {hasValidPhoto ? (
                    <img
                      src={getBrowserSafeImageUrl(student.passport_photo, { width: 140 })}
                      alt={student.name || 'Registered student'}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setBrokenAvatarIds((prev) => ({ ...prev, [avatarKey]: true }))
                      }
                      className="h-10 w-10 shrink-0 rounded-full object-cover border border-sky-400/50 bg-slate-800"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sky-400/40 bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-black text-white">
                      {getStudentInitials(student.name)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-xs font-extrabold text-white">
                        {student.name || 'Student'}
                      </p>
                      {categoryBadge && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            categoryBadge === 'Alumni'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                          }`}
                        >
                          {categoryBadge}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                      <span className="truncate">{instituteDisplay}</span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatRelativeJoinTime(student.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="text-[10px] font-medium text-slate-300">
              Limited 20 seats / campus
            </span>
            <button
              type="button"
              onClick={() => {
                setShowRecentPopup(false);
                handleRegisterClick();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:brightness-110 transition-all cursor-pointer"
            >
              Join Now <FaArrowRight size={9} />
            </button>
          </div>
        </aside>
      )}

      {/* Floating Quick-Register Widget */}
      {showFloatingRegister && !dismissedFloatingRegister && !showRecentPopup && !activeMemory && !isMemoryModalOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 flex items-center gap-2 rounded-full border border-sky-400/40 bg-slate-950/90 p-1.5 pl-3 shadow-[0_12px_32px_-6px_rgba(2,132,199,0.55)] backdrop-blur-md">
          <div className="hidden sm:flex flex-col leading-tight pr-1">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              20 Seats / Campus
            </span>
            <span className="text-xs font-extrabold text-white">Manali 2027 • ₹7.5K / ₹8K Alumni</span>
          </div>
          <button
            type="button"
            onClick={handleRegisterClick}
            className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-4 py-2 text-xs font-black text-white shadow hover:brightness-110 transition-all cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-carnival-shine"
            />
            <span className="relative">Register Now</span>
            <FaArrowRight size={10} className="relative transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={() => setDismissedFloatingRegister(true)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Dismiss registration widget"
            title="Hide"
          >
            <FaTimes size={11} />
          </button>
        </div>
      )}

      {/* Full-Screen Memories Lightbox */}
      {activeMemory && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/95 p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-4 top-4 z-20 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
            aria-label="Close full-screen viewer"
          >
            <FaTimes size={18} />
          </button>

          {filteredMemories.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + filteredMemories.length) % filteredMemories.length);
                }}
                className="absolute left-3 sm:left-6 z-20 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
                aria-label="Previous memory"
              >
                <FaChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % filteredMemories.length);
                }}
                className="absolute right-3 sm:right-6 z-20 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
                aria-label="Next memory"
              >
                <FaChevronRight size={18} />
              </button>
            </>
          )}

          <div
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {activeMemory.media_type === 'video' ? (
              <video
                src={activeMemory.src}
                controls
                autoPlay
                playsInline
                className="max-h-[75vh] w-full rounded-2xl bg-black object-contain shadow-2xl"
              />
            ) : (
              <img
                src={getBrowserSafeImageUrl(activeMemory.src, { width: 1400 })}
                alt={activeMemory.caption || 'Carnival memory'}
                className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />
            )}
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center backdrop-blur">
              <p className="text-xs sm:text-sm font-semibold text-white">{activeMemory.caption}</p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                {lightboxIndex + 1} / {filteredMemories.length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Carnival Memory Modal */}
      {isMemoryModalOpen && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeMemoryModal}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-sky-500/30 bg-slate-900 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                {targetNightTitle ? (
                  <>
                    <FaCameraRetro className="text-sky-400" />
                    {editingMemory ? `Change ${targetNightTitle} Image` : `Add ${targetNightTitle} Image`}
                  </>
                ) : (
                  <>
                    <FaVideo className="text-sky-400" />
                    {editingMemory ? 'Edit Carnival Memory' : 'Add Carnival Memories'}
                  </>
                )}
              </h3>
              <button
                type="button"
                disabled={isSavingMemory}
                onClick={closeMemoryModal}
                className="text-slate-400 hover:text-white"
              >
                <FaTimes size={18} />
              </button>
            </div>

            <form onSubmit={handleMemorySubmit} className="space-y-4">
              {targetNightTitle ? (
                <>
                  <div className="rounded-xl border border-sky-500/20 bg-slate-950/70 px-3 py-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">Special Night Card</p>
                    <p className="mt-0.5 text-sm font-extrabold text-white">{targetNightTitle}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      This image will display on the {targetNightTitle} card and save to Carnival Memories.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                      Choose Image * (JPG, PNG, HEIC, WEBP)
                    </label>
                    <input
                      type="file"
                      required
                      accept={ACCEPTED_IMAGE_FORMATS}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setMemoryFiles(files.slice(0, 1));
                      }}
                      className="w-full text-xs sm:text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300"
                    />
                    {memoryFiles.length > 0 && (
                      <p className="mt-1.5 text-xs text-emerald-400 break-words">
                        Selected: {memoryFiles[0].name}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Type *</label>
                    <select
                      value={memoryType}
                      onChange={(e) => setMemoryType(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-white"
                    >
                      <option value="photo">Photo</option>
                      <option value="video">Video / Reel</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                      {editingMemory
                        ? 'Choose New File (Optional)'
                        : 'Choose File(s) * (JPG, PNG, HEIC, MP4, MOV)'}
                    </label>
                    <input
                      type="file"
                      required={!editingMemory}
                      multiple={!editingMemory}
                      accept={ACCEPTED_MEDIA_FORMATS}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setMemoryFiles(files);
                        if (files[0]) {
                          setMemoryType(isVideoFile(files[0]) ? 'video' : 'photo');
                        }
                      }}
                      className="w-full text-xs sm:text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300"
                    />
                    {memoryFiles.length > 0 && (
                      <p className="mt-1.5 text-xs text-emerald-400 break-words">
                        Selected ({memoryFiles.length}): {memoryFiles.map((f) => f.name).join(', ')}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Caption *</label>
                    <input
                      required
                      type="text"
                      value={memoryCaption}
                      onChange={(e) => setMemoryCaption(e.target.value)}
                      placeholder="e.g. Bonfire Night at Manali"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-white"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSavingMemory}
                  onClick={closeMemoryModal}
                  className="rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingMemory}
                  className="rounded-lg bg-sky-500 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-sky-400 disabled:opacity-50"
                >
                  {isSavingMemory ? 'Saving...' : editingMemory ? 'Update Memory' : 'Save Memory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterIITCarnival;
