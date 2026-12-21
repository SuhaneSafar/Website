import React, { useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useRegistration } from '../context/RegistrationContext';
import { submitRegistration } from '../api/events';
import {
  uploadImageToCloudinary,
  ACCEPTED_IMAGE_FORMATS,
  validateImageFile,
  getPdfSafeImageUrl,
} from '../api/cloudinary';
import { FaTimes, FaCloudUploadAlt, FaQrcode, FaRegCopy, FaCheck, FaCheckCircle, FaDownload } from 'react-icons/fa';

// UPI and QR CODE
const UPI_ID = "9635181037@apl";
const QR_IMAGE = "/payment-qr.jpg";

const CARNIVAL_PICKUP_POINTS = ['IIT Delhi', 'IIT Roorkee', 'Chandigarh'];
const CARNIVAL_INSTITUTE_TYPES = ['IIT', 'NIT', 'IIIT', 'IIM', 'Alumni', 'Other College'];
const CARNIVAL_SQUAD_GAMES = [
  'Volleyball',
  'Group Dance',
  'Couple Dance',
  'Musical Chair',
  'Cup Stacking',
  'Human-Tic-Tac-Toe',
  'Head, Shoulder, Knee & Toe',
];
const CARNIVAL_SOLO_GAMES = [
  'Singing',
  'Dancing',
  'Open Mic',
  'Push-Up',
  'Fashion Show',
  'Drawing & Sketching',
];

const generateCarnivalRegistrationCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const code = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `CARN27-${code}`;
};

const INITIAL_FORM_DATA = {
  name: '',
  age: '',
  gender: '',
  blood_group: '',
  course: '',
  institution: '',
  department: '',
  roll_number: '',
  whatsapp: '',
  emergency_contact: '',
  email: '',
  medical_issue: '',
  friends_joining: '',
  pickup_drop: '',
  transaction_no: '',
  // Carnival 2.0 specific fields
  institute_type: '',
  campus_name: '',
  college_email: '',
  tshirt_size: '',
  hobbies: '',
  referral_code: '',
};

const ImageUploadField = ({ label, subtitle, file, preview, previewError, onPreviewError, onChange }) => (
  <div className="space-y-2">
    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">{label}</label>
    <div className="flex items-center justify-center w-full">
      <label className="flex flex-col items-center justify-center w-full min-h-[112px] border-2 border-slate-700 border-dashed rounded-lg cursor-pointer bg-slate-950/50 hover:bg-slate-800/50 transition-colors">
        <div className="flex flex-col items-center justify-center py-4 px-4 text-center">
          <FaCloudUploadAlt className="w-7 h-7 mb-1.5 text-sky-400" />
          <p className="mb-1 text-xs sm:text-sm text-slate-300">
            <span className="font-semibold text-sky-400">Click to upload</span> {subtitle}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500">
            Supports all image formats: JPG, PNG, HEIC, WEBP, etc. (Max 10MB)
          </p>
        </div>
        <input
          type="file"
          className="hidden"
          accept={ACCEPTED_IMAGE_FORMATS}
          onChange={onChange}
        />
      </label>
    </div>
    {file && (
      <div className="mt-2 flex flex-col items-center gap-2">
        {preview && !previewError ? (
          <img
            src={preview}
            alt="Upload preview"
            onError={onPreviewError}
            className="h-28 object-contain rounded-md border border-slate-700"
          />
        ) : (
          <div className="px-4 py-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-medium break-all text-center">
            Selected: {file.name} (Ready to upload)
          </div>
        )}
      </div>
    )}
  </div>
);

const formatReceiptDate = (dateValue) => {
  if (!dateValue) return 'TBA';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsed);
};

const getTripTypeLabel = (tripType) => {
  if (tripType === 'adventure') return 'Upcoming Adventure';
  if (tripType === 'inter_iit_2.0') return 'Inter IIT Carnival 2.0';
  return 'Community Trip';
};

const RegistrationModal = () => {
  const { isRegistrationModalOpen, closeRegistrationModal, selectedTrip } = useRegistration();

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [selectedGames, setSelectedGames] = useState([]);
  const [otherGameText, setOtherGameText] = useState('');

  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState(null);
  const [screenshotPreviewError, setScreenshotPreviewError] = useState(false);
  const [adharIdFile, setAdharIdFile] = useState(null);
  const [adharIdPreview, setAdharIdPreview] = useState(null);
  const [adharPreviewError, setAdharPreviewError] = useState(false);
  const [collegeIdFile, setCollegeIdFile] = useState(null);
  const [collegeIdPreview, setCollegeIdPreview] = useState(null);
  const [collegeIdPreviewError, setCollegeIdPreviewError] = useState(false);
  const [passportPhotoFile, setPassportPhotoFile] = useState(null);
  const [passportPhotoPreview, setPassportPhotoPreview] = useState(null);
  const [passportPhotoPreviewError, setPassportPhotoPreviewError] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState(null);
  const [isCodeCopied, setIsCodeCopied] = useState(false);

  const isCarnival = selectedTrip?.type === 'inter_iit_2.0';
  const isAlumni = isCarnival && formData.institute_type === 'Alumni';
  const carnivalPackagePrice = isCarnival ? (isAlumni ? 8000 : 7500) : selectedTrip?.price;
  const carnivalPackageLabel = isAlumni ? '8,000 (Alumni)' : '7,500';

  useEffect(() => {
    if (!isRegistrationModalOpen) {
      setConfirmedReceipt(null);
      setIsCodeCopied(false);
    }
  }, [isRegistrationModalOpen]);

  const resetModalForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setSelectedGames([]);
    setOtherGameText('');
    setPaymentScreenshot(null);
    setScreenshotPreview(null);
    setScreenshotPreviewError(false);
    setAdharIdFile(null);
    setAdharIdPreview(null);
    setAdharPreviewError(false);
    setCollegeIdFile(null);
    setCollegeIdPreview(null);
    setCollegeIdPreviewError(false);
    setPassportPhotoFile(null);
    setPassportPhotoPreview(null);
    setPassportPhotoPreviewError(false);
    setConfirmedReceipt(null);
    setIsCodeCopied(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetModalForm();
    closeRegistrationModal();
  };

  // Memoize to prevent recalculation on every form keystroke
  const pickupOptions = useMemo(() => {
    return selectedTrip?.pickupDrop
      ? selectedTrip.pickupDrop.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
      : [];
  }, [selectedTrip]);

  if (!isRegistrationModalOpen || !selectedTrip) return null;

  const payableAmount = 2000; // Fixed registration advance amount

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(UPI_ID);
    toast.success('UPI ID copied!');
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleImageFileSelect = (file, { maxMb = 10, label = 'Image', onSelect, onPreview, onPreviewError }) => {
    if (!file) return;
    const { valid, error } = validateImageFile(file, { maxMb, label });
    if (!valid) {
      toast.error(error);
      return;
    }

    onSelect(file);
    onPreviewError(false);

    const isHeicLike = /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type);
    if (isHeicLike) {
      onPreview(null);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => onPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e) => {
    handleImageFileSelect(e.target.files[0], {
      maxMb: 10,
      label: 'Payment screenshot',
      onSelect: setPaymentScreenshot,
      onPreview: setScreenshotPreview,
      onPreviewError: setScreenshotPreviewError,
    });
  };

  const handleAdharIdChange = (e) => {
    handleImageFileSelect(e.target.files[0], {
      maxMb: 10,
      label: 'Aadhaar / ID image',
      onSelect: setAdharIdFile,
      onPreview: setAdharIdPreview,
      onPreviewError: setAdharPreviewError,
    });
  };

  const handleCollegeIdChange = (e) => {
    handleImageFileSelect(e.target.files[0], {
      maxMb: 10,
      label: 'College ID image',
      onSelect: setCollegeIdFile,
      onPreview: setCollegeIdPreview,
      onPreviewError: setCollegeIdPreviewError,
    });
  };

  const handlePassportPhotoChange = (e) => {
    handleImageFileSelect(e.target.files[0], {
      maxMb: 10,
      label: 'Passport photo',
      onSelect: setPassportPhotoFile,
      onPreview: setPassportPhotoPreview,
      onPreviewError: setPassportPhotoPreviewError,
    });
  };

  const toggleGameSelection = (game) => {
    setSelectedGames((prev) =>
      prev.includes(game) ? prev.filter((item) => item !== game) : [...prev, game]
    );
  };

  const generatePDFReceipt = async (registrationData, logoImg, screenshotImg) => {
    // Loaded on demand so the PDF library isn't in the main bundle for every visitor.
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;

    if (logoImg) {
      doc.addImage(logoImg, 'PNG', 15, 10, 28, 28, 'logo', 'FAST');
    }

    // Suhane Safar Branding
    doc.setFontSize(20);
    doc.setTextColor(14, 165, 233); // Sky Blue
    doc.text("Suhane Safar", 95, 19, { align: "center" });

    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text("Trip Registration Receipt", 95, 27, { align: "center" });

    doc.setFontSize(8.5);
    doc.text(`Receipt Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`, 95, 34, { align: "center" });

    // Office Addresses (Top Right Corner)
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text("IIT Roorkee, Roorkee, Uttarakhand,", 195, 14, { align: "right" });
    doc.text("6267598807,", 195, 19, { align: "right" });
    doc.text("IIT Delhi, Hauz Khas, New Delhi,", 195, 25, { align: "right" });
    doc.text("9635181037", 195, 30, { align: "right" });

    doc.setDrawColor(180, 180, 180);
    doc.line(15, 42, 195, 42);

    // Trip Details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text("Trip Details", 20, 51);

    autoTable(doc, {
      startY: 56,
      head: [['Trip Name', 'Type', 'Duration', 'Start Date', 'End Date', 'Amount Paid']],
      body: [
        [
          registrationData.trip_title,
          getTripTypeLabel(registrationData.trip_type),
          selectedTrip.duration || 'N/A',
          formatReceiptDate(selectedTrip.startDate),
          formatReceiptDate(selectedTrip.endDate),
          `₹${payableAmount || 'N/A'}`
        ]
      ],
      theme: 'grid',
      headStyles: { fillColor: [14, 165, 233] },
      styles: { fontSize: 9 }, // slightly smaller font to fit 6 columns easily
    });

    let finalY = doc.lastAutoTable.finalY || 80;
    // User Details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text("Traveler Information", 20, finalY + 14);

    const institutionDetails = [
      registrationData.institution,
      registrationData.course ? `(${registrationData.course})` : '',
    ].filter(Boolean).join(' ') || 'N/A';

    const travelerRows = [
      ...(registrationData.registration_code
        ? [['Registration ID', registrationData.registration_code]]
        : []),
      ['Full Name', registrationData.name],
      ['Age / Gender', `${registrationData.age} / ${registrationData.gender}`],
      ['Blood Group', registrationData.blood_group || 'N/A'],
      ['Email', registrationData.email],
      ...(registrationData.college_email
        ? [['College ID Email', registrationData.college_email]]
        : []),
      ['WhatsApp / Mobile', registrationData.whatsapp],
      ['Emergency Contact', registrationData.emergency_contact],
      ['Institution', institutionDetails],
      ...(registrationData.campus_name
        ? [['Campus Name', registrationData.campus_name]]
        : []),
      ...(registrationData.department
        ? [['Branch / Department', registrationData.department]]
        : []),
      ...(registrationData.roll_number
        ? [['Roll Number', registrationData.roll_number]]
        : []),
      ...(registrationData.trip_type === 'inter_iit_2.0'
        ? [
          ['Travel Schedule', '22 Jan Departure (IIT Delhi) -> 23 Jan Manali Arrival'],
          [
            'Package Cost',
            /\bAlumni\b/i.test(registrationData.institution || '')
              ? '₹8,000 (Alumni)'
              : '₹7,500',
          ],
        ]
        : []),
      ...(registrationData.tshirt_size
        ? [['T-Shirt Size', registrationData.tshirt_size]]
        : []),
      ...(registrationData.hobbies ? [['Hobbies', registrationData.hobbies]] : []),
      ...(registrationData.games ? [['Games / Activities', registrationData.games]] : []),
      ...(registrationData.referral_code
        ? [['Referral Code', registrationData.referral_code]]
        : []),
      ['Medical Issues', registrationData.medical_issue],
      ['Friends Joining', registrationData.friends_joining],
      ['Pickup Location', registrationData.pickup_drop],
      ['Payment Transaction No.', registrationData.transaction_no],
      ...(registrationData.payment_status
        ? [['Payment Status', registrationData.payment_status.toUpperCase()]]
        : []),
    ];

    autoTable(doc, {
      startY: finalY + 19,
      body: travelerRows,
      theme: 'striped',
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 } },
    });

    // Footer (Page 1)
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text("Thank you for choosing Suhane Safar! For any queries, please contact us.", pageWidth / 2, pageHeight - 15, { align: "center" });

    // Payment Screenshot (Dedicated Page for Large Display)
    if (screenshotImg) {
      doc.addPage();
      doc.setFontSize(16);
      doc.setTextColor(14, 165, 233);
      doc.text("Payment Screenshot", 15, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Transaction No: ${registrationData.transaction_no || 'N/A'}`, 15, 27);

      doc.setDrawColor(200, 200, 200);
      doc.line(15, 32, 195, 32);

      const startY = 38;
      const maxW = 175;
      const maxH = pageHeight - startY - 25;
      const aspect = screenshotImg.width / screenshotImg.height;
      let renderW = maxW;
      let renderH = renderW / aspect;
      if (renderH > maxH) {
        renderH = maxH;
        renderW = renderH * aspect;
      }
      const renderX = (pageWidth - renderW) / 2;

      doc.setDrawColor(210, 210, 210);
      doc.rect(renderX - 0.5, startY - 0.5, renderW + 1, renderH + 1);
      doc.addImage(screenshotImg.dataUrl, 'JPEG', renderX, startY, renderW, renderH, 'payment_screenshot', 'MEDIUM');

      doc.setFontSize(10);
      doc.setTextColor(150, 150, 150);
      doc.text("Thank you for choosing Suhane Safar! For any queries, please contact us.", pageWidth / 2, pageHeight - 15, { align: "center" });
    }

    doc.save(`Suhane_Safar_Registration_${formData.name.replace(/\s+/g, '_')}.pdf`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isCarnival) {
      if (!CARNIVAL_INSTITUTE_TYPES.includes(formData.institute_type)) {
        toast.error('Please select a valid Institute Category');
        return;
      }
      if (!['S', 'M', 'L', 'XL'].includes(formData.tshirt_size)) {
        toast.error('Please select your T-Shirt size (S, M, L, XL)');
        return;
      }
      if (!collegeIdFile) {
        toast.error('Please upload your College ID card image');
        return;
      }
      if (!passportPhotoFile) {
        toast.error('Please upload your passport size photo');
        return;
      }
      if (selectedGames.length === 0) {
        toast.error('Please select at least one game/activity');
        return;
      }
      if (selectedGames.includes('Other') && !otherGameText.trim()) {
        toast.error('Please specify your other game/activity');
        return;
      }
    }

    if (!adharIdFile) {
      toast.error('Please upload your Aadhaar ID or other valid ID image');
      return;
    }

    if (!paymentScreenshot) {
      toast.error('Please upload a payment screenshot');
      return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading('Processing Registration...');

    try {
      // 1. Upload Payment Screenshot & ID Proofs to Cloudinary
      const [imageUrl, adharIdUrl, collegeIdUrl, passportPhotoUrl] = await Promise.all([
        uploadImageToCloudinary(paymentScreenshot, 'registrations'),
        uploadImageToCloudinary(adharIdFile, 'registrations/id_proofs'),
        isCarnival && collegeIdFile
          ? uploadImageToCloudinary(collegeIdFile, 'registrations/college_ids')
          : Promise.resolve(null),
        isCarnival && passportPhotoFile
          ? uploadImageToCloudinary(passportPhotoFile, 'registrations/passport_photos')
          : Promise.resolve(null),
      ]);

      const squadPicked = selectedGames
        .filter((g) => g.startsWith('squad:'))
        .map((g) => g.slice('squad:'.length));
      const soloPicked = selectedGames
        .filter((g) => g.startsWith('solo:'))
        .map((g) => g.slice('solo:'.length));
      const hasOtherGame = selectedGames.includes('Other');

      const formattedGames = isCarnival
        ? [
          squadPicked.length ? `Group/Squad: ${squadPicked.join(', ')}` : '',
          soloPicked.length ? `Solo: ${soloPicked.join(', ')}` : '',
          hasOtherGame ? `Other: ${otherGameText.trim()}` : '',
        ]
          .filter(Boolean)
          .join(' | ')
        : null;

      const normalizedInstitution = isCarnival
        ? new RegExp(`\\b${formData.institute_type}\\b`, 'i').test(formData.institution)
          ? formData.institution.trim()
          : `${formData.institute_type} - ${formData.institution.trim()}`
        : formData.institution;

      const carnivalRegistrationCode = isCarnival ? generateCarnivalRegistrationCode() : null;

      // 2. Prepare Data for Supabase (keep non-Carnival payloads untouched)
      const registrationData = {
        trip_type: selectedTrip.type || 'adventure',
        trip_id: selectedTrip.id ?? '00000000-0000-0000-0000-000000000000',
        trip_title: selectedTrip.title,
        name: formData.name.trim(),
        age: parseInt(formData.age, 10),
        gender: formData.gender,
        blood_group: formData.blood_group,
        course: formData.course,
        institution: normalizedInstitution,
        department: formData.department.trim(),
        roll_number: formData.roll_number.trim(),
        adhar_id: adharIdUrl,
        whatsapp: formData.whatsapp.trim(),
        emergency_contact: formData.emergency_contact.trim(),
        email: formData.email.trim(),
        medical_issue: formData.medical_issue.trim() || 'None',
        friends_joining: formData.friends_joining.trim() || 'None',
        pickup_drop: formData.pickup_drop.trim(),
        transaction_no: formData.transaction_no.trim(),
        payment_screenshot: imageUrl,
        ...(isCarnival
          ? {
            registration_code: carnivalRegistrationCode,
            campus_name: formData.campus_name.trim(),
            college_email: formData.college_email.trim(),
            college_id_card: collegeIdUrl,
            passport_photo: passportPhotoUrl,
            tshirt_size: formData.tshirt_size,
            hobbies: formData.hobbies.trim(),
            referral_code: formData.referral_code.trim() || null,
            games: formattedGames,
            payment_status: 'pending',
          }
          : {}),
      };

      // 3. Save to Supabase
      const { error: dbError } = await submitRegistration(registrationData);

      if (dbError) throw new Error(dbError);

      // 4. Send Email Notification via Web3Forms
      try {
        const emailResponse = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            access_key: import.meta.env.VITE_WEB3FORMS_ACCESS_KEY,
            subject: isCarnival
              ? `New Carnival 2.0 Registration (${carnivalRegistrationCode}) - ${formData.name}`
              : `New Trip Registration - ${formData.name} (${selectedTrip.title})`,
            from_name: "Suhane Safar Notifications",
            ...(carnivalRegistrationCode ? { Registration_ID: carnivalRegistrationCode } : {}),
            Name: formData.name,
            Email: formData.email || 'Not provided',
            WhatsApp: formData.whatsapp || 'Not provided',
            Emergency_Contact: formData.emergency_contact || 'Not provided',
            Blood_Group: formData.blood_group || 'Not provided',
            Trip: selectedTrip.title,
            Trip_Type: registrationData.trip_type,
            Package_Price: isCarnival
              ? `₹${carnivalPackagePrice}${isAlumni ? ' (Alumni)' : ''}`
              : (selectedTrip.price ? `₹${selectedTrip.price}` : 'N/A'),
            ...(isCarnival ? { Travel_Schedule: '22 Jan Departure from IIT Delhi • 23 Jan Manali Arrival' } : {}),
            Amount_Paid: `₹${payableAmount}`,
            Transaction_ID: formData.transaction_no,
            Pickup_Point: formData.pickup_drop,
            Institution: [normalizedInstitution, formData.course ? `(${formData.course})` : ''].filter(Boolean).join(' ') || 'Not provided',
            ...(isCarnival
              ? {
                Campus_Name: formData.campus_name,
                College_ID_Email: formData.college_email,
                College_ID_Card: collegeIdUrl,
                Passport_Photo: passportPhotoUrl,
                TShirt_Size: formData.tshirt_size,
                Hobbies: formData.hobbies,
                Games: formattedGames,
                Referral_Code: formData.referral_code || 'None',
                Payment_Status: 'pending',
              }
              : {}),
            Department: formData.department || 'Not provided',
            Roll_Number: formData.roll_number || 'Not provided',
            Adhar_ID: adharIdUrl,
            Medical_Issues: formData.medical_issue || 'None',
            Friends_Joining: formData.friends_joining || 'None',
            Payment_Screenshot: imageUrl
          })
        });
        if (!emailResponse.ok) {
          console.error("Email delivery failed with status:", emailResponse.status);
        }
      } catch (emailErr) {
        console.error("Email delivery failed:", emailErr);
      }

      // 5. Load Logo & Payment Screenshot and Generate PDF Receipt
      const [logoImg, screenshotImg] = await Promise.all([
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxSize = 200; // drastically shrink resolution for the PDF logo
            let w = img.width;
            let h = img.height;

            if (w > h) {
              if (w > maxSize) {
                h *= maxSize / w;
                w = maxSize;
              }
            } else {
              if (h > maxSize) {
                w *= maxSize / h;
                h = maxSize;
              }
            }

            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/png', 0.7)); // compress to base64
          };
          img.onerror = () => resolve(null);
          img.src = '/image.png';
        }),
        new Promise((resolve) => {
          if (!paymentScreenshot) return resolve(null);

          const renderImageToJpeg = (src, { useCors = false, onError } = {}) => {
            const img = new Image();
            if (useCors) img.crossOrigin = 'anonymous';
            img.onload = () => {
              try {
                const canvas = document.createElement('canvas');
                const maxDim = 1200;
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;

                if (w > h && w > maxDim) {
                  h = Math.round((h * maxDim) / w);
                  w = maxDim;
                } else if (h >= w && h > maxDim) {
                  w = Math.round((w * maxDim) / h);
                  h = maxDim;
                }

                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                const result = {
                  dataUrl: canvas.toDataURL('image/jpeg', 0.85),
                  width: w,
                  height: h,
                };
                if (src.startsWith('blob:')) URL.revokeObjectURL(src);
                resolve(result);
              } catch {
                if (onError) onError();
                else resolve(null);
              }
            };
            img.onerror = () => {
              if (onError) onError();
              else resolve(null);
            };
            img.src = src;
          };

          const objectUrl = URL.createObjectURL(paymentScreenshot);
          renderImageToJpeg(objectUrl, {
            onError: () => {
              URL.revokeObjectURL(objectUrl);
              // Fallback to Cloudinary JPEG conversion when browser can't decode HEIC/HEIF locally
              const jpegUrl = getPdfSafeImageUrl(imageUrl);
              if (jpegUrl && jpegUrl !== imageUrl) {
                renderImageToJpeg(jpegUrl, { useCors: true, onError: () => resolve(null) });
              } else {
                resolve(null);
              }
            },
          });
        }),
      ]);

      await generatePDFReceipt(registrationData, logoImg, screenshotImg);

      toast.success('Registration Successful! Receipt Downloaded.', { id: loadingToast });

      if (isCarnival) {
        try {
          const summary = {
            registration_code: registrationData.registration_code,
            name: registrationData.name,
            campus_name: registrationData.campus_name,
            institution: registrationData.institution,
            pickup_drop: registrationData.pickup_drop,
            tshirt_size: registrationData.tshirt_size,
            games: registrationData.games,
            transaction_no: registrationData.transaction_no,
            payment_status: registrationData.payment_status,
            created_at: new Date().toISOString(),
          };
          localStorage.setItem('carnival_last_registration', JSON.stringify(summary));
          window.dispatchEvent(new CustomEvent('carnival-registration-updated', { detail: summary }));
        } catch {
          // Ignore storage quota errors in private browsing
        }
        setConfirmedReceipt({
          registrationData,
          logoImg,
          screenshotImg,
        });
      } else {
        setTimeout(() => {
          handleClose();
        }, 1500);
      }

    } catch (err) {
      toast.error(err?.message || 'Registration failed. Please try again.', { id: loadingToast });
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center py-3 px-3 sm:py-6 sm:px-6">
      <div
        className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"
        onClick={handleClose}
      ></div>

      <div className="relative w-full max-w-4xl bg-slate-900 border border-sky-500/30 rounded-2xl shadow-2xl flex flex-col h-full max-h-[95vh] overflow-hidden">

        {/* Header */}
        <div className="bg-slate-800/80 px-4 sm:px-6 py-4 flex justify-between items-center border-b border-white/5 shrink-0 z-10 shadow-md">
          <div className="min-w-0 pr-3">
            <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-white to-sky-300 bg-clip-text text-transparent truncate">
              {isCarnival ? 'Adventure Carnival 2.0 Registration' : 'Register for Trip'}
            </h2>
            <p className="text-sky-400 text-xs sm:text-sm font-medium mt-0.5 truncate">
              {selectedTrip.title}
              {isCarnival ? ` • 22 Jan Dep. (IIT Delhi) → 23 Jan Manali Arrival • ₹${carnivalPackageLabel}` : ''}
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-white transition-colors p-2 bg-slate-800 rounded-full hover:bg-slate-700 shrink-0"
          >
            <FaTimes size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-sky-500/50 scrollbar-track-transparent">
          {confirmedReceipt ? (
            <div className="p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <FaCheckCircle size={36} />
              </div>
              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-white">Registration Confirmed!</h3>
                <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-lg">
                  Your seat request for <span className="text-sky-400 font-semibold">{selectedTrip.title}</span> has been submitted and your PDF receipt has been downloaded.
                </p>
              </div>

              <div className="w-full max-w-md rounded-2xl border border-sky-500/30 bg-slate-800/60 p-5 space-y-3">
                <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">Unique Registration ID</p>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl sm:text-3xl font-mono font-black tracking-wider text-sky-300 select-all">
                    {confirmedReceipt.registrationData.registration_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(confirmedReceipt.registrationData.registration_code);
                      setIsCodeCopied(true);
                      toast.success('Registration ID copied!');
                      setTimeout(() => setIsCodeCopied(false), 2000);
                    }}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    title="Copy Registration ID"
                  >
                    {isCodeCopied ? <FaCheck className="text-emerald-400" /> : <FaRegCopy />}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10 text-xs text-left">
                  <div className="text-slate-400">Campus: <span className="text-white font-medium">{confirmedReceipt.registrationData.campus_name}</span></div>
                  <div className="text-slate-400">Pickup: <span className="text-white font-medium">{confirmedReceipt.registrationData.pickup_drop}</span></div>
                  <div className="text-slate-400">T-Shirt Size: <span className="text-sky-300 font-semibold">{confirmedReceipt.registrationData.tshirt_size}</span></div>
                  <div className="text-slate-400">
                    Package:{' '}
                    <span className="text-white font-medium">
                      ₹{/\bAlumni\b/i.test(confirmedReceipt.registrationData.institution || '') ? '8,000 (Alumni)' : '7,500'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <button
                  type="button"
                  onClick={() =>
                    generatePDFReceipt(
                      confirmedReceipt.registrationData,
                      confirmedReceipt.logoImg,
                      confirmedReceipt.screenshotImg
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold border border-sky-500/30 transition-colors"
                >
                  <FaDownload size={14} /> Download Receipt Again
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold shadow-lg"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form id="registration-form" onSubmit={handleSubmit} className="p-4 sm:p-6 md:p-8 space-y-7">

              {isCarnival && (
                <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-4 text-xs sm:text-sm text-indigo-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div>
                      <span className="font-bold text-white">Eligibility:</span> Open for{' '}
                      <span className="font-bold text-sky-300">IIT, NIT, IIIT, IIM, Other Colleges</span> (₹7,500) &amp;{' '}
                      <span className="font-bold text-amber-300">Alumni (₹8,000)</span>.
                    </div>
                    <div className="text-[11px] sm:text-xs text-sky-200">
                      <span className="font-semibold text-white">Schedule:</span> 22 Jan Departure from IIT Delhi &bull; 23 Jan Manali Arrival (Till 26 Jan)
                    </div>
                  </div>
                  <span className="inline-flex items-center self-start sm:self-auto shrink-0 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-xs font-bold text-amber-300">
                    Limited Seats • 20 per campus
                  </span>
                </div>
              )}

              {/* Payment Section */}
              <div className="bg-slate-800/50 border border-sky-500/20 rounded-xl p-4 sm:p-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <FaQrcode className="text-sky-400" /> Payment Details
                </h3>

                <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
                  <div className="bg-white p-1.5 rounded-xl shrink-0 mx-auto md:mx-0 shadow-md">
                    <img
                      src={QR_IMAGE}
                      alt="UPI Payment QR Code (9635181037@apl)"
                      className="w-40 sm:w-44 h-auto object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex-1 space-y-4 text-slate-300 w-full">
                    <div className="flex flex-col gap-1">
                      {selectedTrip.price && (
                        isCarnival ? (
                          <div className="space-y-0.5">
                            <p className="text-sm text-slate-300">
                              Total Carnival Package:{' '}
                              <span className={isAlumni ? 'text-amber-300 font-bold' : 'text-white font-bold'}>
                                ₹{carnivalPackageLabel} per person
                              </span>
                            </p>
                            <p className="text-xs text-slate-400">
                              Students: <span className="text-slate-200 font-semibold">₹7,500</span> &bull; Alumni:{' '}
                              <span className="text-amber-300 font-semibold">₹8,000</span>
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            Total Trip Price: <span className="text-white line-through opacity-70 decoration-red-500/50">₹{selectedTrip.price}</span>
                          </p>
                        )
                      )}
                      <p className="text-sm text-sky-400 font-bold uppercase tracking-wider mt-1">Registration Advance</p>
                      <p className="text-3xl sm:text-4xl font-black text-white">₹{payableAmount}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-400">UPI ID</p>
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-base sm:text-lg font-medium text-white tracking-wide select-all">{UPI_ID}</p>
                        <button
                          type="button"
                          onClick={handleCopyUPI}
                          className="text-slate-400 hover:text-sky-400 transition-colors p-1.5 bg-slate-800/80 rounded-md hover:bg-slate-700"
                          title="Copy UPI ID"
                        >
                          {isCopied ? <FaCheck size={16} className="text-green-500" /> : <FaRegCopy size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Personal Details */}
              <div className="space-y-5">
                <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">Personal Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Full Name *</label>
                    <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="John Doe" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Age *</label>
                      <input required type="number" name="age" min="16" max="100" value={formData.age} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="21" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Gender *</label>
                      <select required name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none">
                        <option value="" disabled>Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">
                      {isCarnival ? 'Mobile Number (WhatsApp) *' : 'WhatsApp Number *'}
                    </label>
                    <input required type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="+91 9876543210" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Emergency Contact *</label>
                    <input required type="tel" name="emergency_contact" value={formData.emergency_contact} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="+91 9123456789" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Email ID *</label>
                    <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="john@example.com" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Blood Group *</label>
                    <select required name="blood_group" value={formData.blood_group} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none">
                      <option value="" disabled>Select</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="Not Known">Not Known</option>
                    </select>
                  </div>
                </div>

                {isCarnival && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">T-Shirt Size *</label>
                      <select
                        required
                        name="tshirt_size"
                        value={formData.tshirt_size}
                        onChange={handleChange}
                        className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        <option value="" disabled>Select Size</option>
                        <option value="S">S</option>
                        <option value="M">M</option>
                        <option value="L">L</option>
                        <option value="XL">XL</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Hobbies *</label>
                      <input required type="text" name="hobbies" value={formData.hobbies} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. Trekking, Singing, Photography, Chess" />
                    </div>
                  </div>
                )}

                <ImageUploadField
                  label="Aadhaar ID / Other Valid ID Image *"
                  subtitle="Aadhaar / Govt ID"
                  file={adharIdFile}
                  preview={adharIdPreview}
                  previewError={adharPreviewError}
                  onPreviewError={() => setAdharPreviewError(true)}
                  onChange={handleAdharIdChange}
                />
              </div>

              {isCarnival ? (
                /* Carnival Academic & Institute Verification (Required) */
                <div className="space-y-5">
                  <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">
                    College / Institute Verification{' '}
                    <span className="text-xs font-normal text-sky-400">(IIT / NIT / IIIT / IIM / Alumni / Other College)</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Institute Category *</label>
                      <select required name="institute_type" value={formData.institute_type} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none">
                        <option value="" disabled>Select Category</option>
                        {CARNIVAL_INSTITUTE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t === 'Alumni' ? 'Alumni (₹8,000)' : t}
                          </option>
                        ))}
                      </select>
                      {isAlumni && (
                        <p className="text-[11px] font-semibold text-amber-300 mt-1">
                          Alumni category selected — total package cost is ₹8,000 per person.
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">College / Institute Name *</label>
                      <input required type="text" name="institution" value={formData.institution} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. IIT Roorkee / NIT Trichy / IIM Bangalore" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Campus Name *</label>
                      <input required type="text" name="campus_name" value={formData.campus_name} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. Roorkee Main Campus" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Branch / Department *</label>
                      <input required type="text" name="department" value={formData.department} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. Computer Science, 3rd Year" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">College ID Email *</label>
                      <input required type="email" name="college_email" value={formData.college_email} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. name@iitr.ac.in" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Roll Number</label>
                      <input type="text" name="roll_number" value={formData.roll_number} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. 21114001" />
                    </div>
                  </div>

                  <ImageUploadField
                    label="College ID Card Upload *"
                    subtitle="College ID Card"
                    file={collegeIdFile}
                    preview={collegeIdPreview}
                    previewError={collegeIdPreviewError}
                    onPreviewError={() => setCollegeIdPreviewError(true)}
                    onChange={handleCollegeIdChange}
                  />

                  <ImageUploadField
                    label="Passport Size Photo Upload *"
                    subtitle="Passport Photo"
                    file={passportPhotoFile}
                    preview={passportPhotoPreview}
                    previewError={passportPhotoPreviewError}
                    onPreviewError={() => setPassportPhotoPreviewError(true)}
                    onChange={handlePassportPhotoChange}
                  />
                </div>
              ) : (
                /* Standard Trips: Academic / Professional Details (Optional) */
                <div className="space-y-5">
                  <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">
                    Academic / Professional Details <span className="text-sm font-normal text-slate-400">(Optional)</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Course</label>
                      <select name="course" value={formData.course} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none">
                        <option value="">Select</option>
                        <option value="UG">UG (Undergraduate)</option>
                        <option value="PG">PG (Postgraduate)</option>
                        <option value="Ph-D">Ph-D</option>
                        <option value="Other">Other / Working Professional</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">College / Company Name</label>
                      <input type="text" name="institution" value={formData.institution} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="IIT Delhi / Google" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Department and Year</label>
                      <input type="text" name="department" value={formData.department} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="Computer Science, 3rd Year" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Roll Number</label>
                      <input type="text" name="roll_number" value={formData.roll_number} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. 21114001" />
                    </div>
                  </div>
                </div>
              )}

              {/* Trip Logistics & Activities */}
              <div className="space-y-5">
                <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">
                  {isCarnival ? 'Logistics & Carnival Activities' : 'Trip Logistics'}
                </h3>

                {isCarnival ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Pickup Point *</label>
                      <select required name="pickup_drop" value={formData.pickup_drop} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none">
                        <option value="" disabled>Select Pickup Point</option>
                        {CARNIVAL_PICKUP_POINTS.map((pt) => (
                          <option key={pt} value={pt}>{pt}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Referral Code (Optional)</label>
                      <input type="text" name="referral_code" value={formData.referral_code} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="Enter referral code if any" />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Pickup/Drop Location *</label>
                    <div className="relative">
                      <input
                        required
                        type="text"
                        name="pickup_drop"
                        list="pickup-options"
                        value={formData.pickup_drop}
                        onChange={handleChange}
                        className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        placeholder={selectedTrip?.pickupDrop ? `e.g. ${selectedTrip.pickupDrop}` : "Enter preferred pickup location"}
                      />
                      {pickupOptions.length > 0 && (
                        <datalist id="pickup-options">
                          {pickupOptions.map((opt, i) => (
                            <option key={i} value={opt} />
                          ))}
                        </datalist>
                      )}
                    </div>
                    {pickupOptions.length > 0 && (
                      <p className="text-xs text-slate-400 mt-1">Available options: <span className="text-sky-400 font-medium">{pickupOptions.join(' / ')}</span>. You can select one.</p>
                    )}
                  </div>
                )}

                {isCarnival && (
                  <div className="space-y-4">
                    <label className="text-slate-300 text-xs font-bold uppercase tracking-wider block">
                      Which games would you like to participate in? * <span className="text-slate-400 font-normal normal-case">(Select multiple)</span>
                    </label>

                    {/* Group / Squad Games */}
                    <div className="rounded-xl border border-indigo-500/25 bg-slate-950/40 p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                          Squad / Group Games
                        </span>
                        <span className="text-[11px] text-slate-400">Team / Pair</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {CARNIVAL_SQUAD_GAMES.map((game) => {
                          const key = `squad:${game}`;
                          const isChecked = selectedGames.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleGameSelection(key)}
                              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs sm:text-sm font-medium transition-colors ${isChecked
                                ? 'border-indigo-400 bg-indigo-500/20 text-white'
                                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                                }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${isChecked ? 'border-indigo-400 bg-indigo-500 text-white' : 'border-slate-500'
                                  }`}
                              >
                                {isChecked && <FaCheck />}
                              </span>
                              <span>{game}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Solo Games */}
                    <div className="rounded-xl border border-emerald-500/25 bg-slate-950/40 p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          Solo Games
                        </span>
                        <span className="text-[11px] text-slate-400">Individual</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {CARNIVAL_SOLO_GAMES.map((game) => {
                          const key = `solo:${game}`;
                          const isChecked = selectedGames.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleGameSelection(key)}
                              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs sm:text-sm font-medium transition-colors ${isChecked
                                ? 'border-emerald-400 bg-emerald-500/20 text-white'
                                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                                }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${isChecked ? 'border-emerald-400 bg-emerald-500 text-white' : 'border-slate-500'
                                  }`}
                              >
                                {isChecked && <FaCheck />}
                              </span>
                              <span>{game}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Other Option */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => toggleGameSelection('Other')}
                        className={`inline-flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${selectedGames.includes('Other')
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-slate-700 bg-slate-950/50 text-slate-300 hover:border-slate-500'
                          }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${selectedGames.includes('Other') ? 'border-sky-400 bg-sky-500 text-white' : 'border-slate-500'
                            }`}
                        >
                          {selectedGames.includes('Other') && <FaCheck />}
                        </span>
                        <span>Other (Specify)</span>
                      </button>

                      {selectedGames.includes('Other') && (
                        <input
                          required
                          type="text"
                          value={otherGameText}
                          onChange={(e) => setOtherGameText(e.target.value)}
                          className="w-full bg-slate-950/50 border border-sky-500/50 text-white rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          placeholder="Specify other game / activity you'd like to join"
                        />
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Medical Issues (If Any)</label>
                  <input type="text" name="medical_issue" value={formData.medical_issue} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="Asthma, Motion Sickness, etc. (Leave blank if none)" />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Friends Joining With You?</label>
                  <input type="text" name="friends_joining" value={formData.friends_joining} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="List names (Leave blank if none)" />
                </div>
              </div>

              {/* Verification */}
              <div className="space-y-5">
                <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">Payment Verification</h3>

                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">Transaction Number *</label>
                  <input required type="text" name="transaction_no" value={formData.transaction_no} onChange={handleChange} className="w-full bg-slate-950/50 border border-slate-700 text-white rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none" placeholder="e.g. UPI Ref No: 312345678901" />
                </div>

                <ImageUploadField
                  label="Payment Screenshot *"
                  subtitle="payment screenshot"
                  file={paymentScreenshot}
                  preview={screenshotPreview}
                  previewError={screenshotPreviewError}
                  onPreviewError={() => setScreenshotPreviewError(true)}
                  onChange={handleImageChange}
                />
              </div>

            </form>
          )}
        </div>

        {/* Footer Actions */}
        {!confirmedReceipt && (
          <div className="bg-slate-800/80 px-4 sm:px-6 py-4 flex justify-end gap-3 border-t border-white/5 shrink-0 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 sm:px-5 py-2.5 rounded-lg text-slate-300 font-bold hover:bg-slate-700 transition duration-200 text-sm sm:text-base"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="registration-form"
              disabled={isSubmitting}
              className="px-6 sm:px-8 py-2.5 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold shadow-lg shadow-sky-500/20 hover:shadow-sky-500/40 hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 flex items-center justify-center min-w-[140px] sm:min-w-[170px] text-sm sm:text-base"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Processing...
                </span>
              ) : 'Submit & Get Receipt'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default RegistrationModal;
