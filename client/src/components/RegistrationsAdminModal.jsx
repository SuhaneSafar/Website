import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabaseClient';
import {
  fetchAllRegistrations,
  deleteRegistrationRecord,
  updateRegistrationRecord,
  fetchAdventures,
  fetchCommunityTrips,
} from '../api/events';
import { getBrowserSafeImageUrl, getPdfSafeImageUrl } from '../api/cloudinary';
import {
  FaTimes,
  FaTrash,
  FaExternalLinkAlt,
  FaWhatsapp,
  FaFileExport,
  FaEdit,
  FaDownload,
  FaSearch,
  FaShieldAlt,
  FaChartBar,
  FaCheckCircle,
} from 'react-icons/fa';

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const tripDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const INTER_IIT_DATES = {
  startDate: '2027-01-22',
  endDate: '2027-01-26',
};

const getTripTypeLabel = (tripType) => {
  if (tripType === 'adventure') return 'Upcoming Adventure';
  if (tripType === 'inter_iit_2.0') return 'Inter IIT Carnival 2.0';
  return 'Community Trip';
};

const getTripTypeBadgeClass = (tripType) => {
  if (tripType === 'adventure') return 'bg-orange-500/20 text-orange-400';
  if (tripType === 'inter_iit_2.0') return 'bg-indigo-500/20 text-indigo-300';
  return 'bg-green-500/20 text-green-400';
};

const sanitizeFileName = (value) =>
  (value || 'Registration').toString().trim().replace(/[^a-zA-Z0-9_-]+/g, '_');

const escapeCsvCell = (value, { preserveDigits = false } = {}) => {
  const str = value == null ? '' : String(value);
  const trimmed = str.trim();
  // Prevent Excel from converting long numeric IDs/phones (e.g. UPI Ref No) into scientific notation (2.34E+13)
  if (preserveDigits && /^(?:\d{10,}|0\d+)$/.test(trimmed)) {
    return `"=""${trimmed}"""`;
  }
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safeStr.replace(/"/g, '""')}"`;
};

const DIGIT_PRESERVED_HEADERS = new Set([
  'WhatsApp',
  'Emergency Contact',
  'Roll Number',
  'Transaction No',
]);

const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  { value: 'verified', label: 'Verified', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { value: 'rejected', label: 'Rejected', badgeClass: 'bg-red-500/20 text-red-300 border-red-500/40' },
];

const getPaymentStatusMeta = (status) => {
  const normalized = (status || 'pending').toLowerCase();
  return (
    PAYMENT_STATUS_OPTIONS.find((opt) => opt.value === normalized) || PAYMENT_STATUS_OPTIONS[0]
  );
};

const loadImageForPdf = (src, { isLogo = false, timeoutMs = 10000 } = {}) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);

    let settled = false;
    const finish = (val) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(val);
      }
    };

    const timer = setTimeout(() => finish(null), timeoutMs);
    const img = new Image();
    if (!src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const maxDim = isLogo ? 200 : 1200;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) return finish(null);

        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h >= w && h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!isLogo) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        finish({
          dataUrl: canvas.toDataURL(isLogo ? 'image/png' : 'image/jpeg', isLogo ? 0.7 : 0.85),
          width: w,
          height: h,
        });
      } catch {
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = src;
  });

const RegistrationsAdminModal = ({ isOpen, onClose, lastViewedAt }) => {
  const [registrations, setRegistrations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [exportingId, setExportingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [editingReg, setEditingReg] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [verifyModalReg, setVerifyModalReg] = useState(null);
  const [verifyAmountInput, setVerifyAmountInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadRegistrations();
    }
  }, [isOpen]);

  const loadRegistrations = async () => {
    setIsLoading(true);
    const [
      { data, error },
      { adventures },
      { trips },
    ] = await Promise.all([
      fetchAllRegistrations(),
      fetchAdventures(),
      fetchCommunityTrips(),
    ]);

    if (!error && data) {
      const adventureById = new Map((adventures || []).map((a) => [String(a.id), a]));
      const communityById = new Map((trips || []).map((t) => [String(t.id), t]));
      const adventureByTitle = new Map((adventures || []).map((a) => [a.title, a]));
      const communityByTitle = new Map((trips || []).map((t) => [t.title, t]));

      const enriched = data.map((reg) => {
        const isAdventure = reg.trip_type === 'adventure';
        const byId = isAdventure ? adventureById : communityById;
        const byTitle = isAdventure ? adventureByTitle : communityByTitle;
        const matchedTrip =
          reg.trip_type === 'inter_iit_2.0'
            ? INTER_IIT_DATES
            : (reg.trip_id != null ? byId.get(String(reg.trip_id)) : null) ||
            (reg.trip_title ? byTitle.get(reg.trip_title) : null);

        return {
          ...reg,
          startDate: reg.startDate || matchedTrip?.startDate || null,
          endDate: reg.endDate || matchedTrip?.endDate || null,
        };
      });

      setRegistrations(enriched);
    } else {
      toast.error('Failed to load registrations');
    }
    setIsLoading(false);
  };

  const handleDelete = async (id) => {
    if (deletingId === id) return;
    if (!window.confirm('Are you sure you want to delete this registration?')) return;

    setDeletingId(id);
    const loadingToast = toast.loading('Deleting...');
    try {
      const { error } = await deleteRegistrationRecord(id);
      if (error) {
        toast.error('Failed to delete: ' + error, { id: loadingToast });
      } else {
        toast.success('Deleted successfully', { id: loadingToast });
        setRegistrations(prev => prev.filter(reg => reg.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const openEditModal = (reg) => {
    setEditingReg(reg);
    setEditForm({
      name: reg.name || '',
      age: reg.age ?? '',
      gender: reg.gender || '',
      blood_group: reg.blood_group || '',
      email: reg.email || '',
      whatsapp: reg.whatsapp || '',
      emergency_contact: reg.emergency_contact || '',
      course: reg.course || '',
      institution: reg.institution || '',
      department: reg.department || '',
      roll_number: reg.roll_number || '',
      pickup_drop: reg.pickup_drop || '',
      medical_issue: reg.medical_issue || '',
      friends_joining: reg.friends_joining || '',
      transaction_no: reg.transaction_no || '',
      campus_name: reg.campus_name || '',
      college_email: reg.college_email || '',
      tshirt_size: reg.tshirt_size || '',
      hobbies: reg.hobbies || '',
      games: reg.games || '',
      referral_code: reg.referral_code || '',
      payment_status: reg.payment_status || 'pending',
      payment_received: reg.payment_received || '',
    });
  };

  const commitPaymentStatusUpdate = async (reg, newStatus, paymentReceivedText = undefined) => {
    if (updatingStatusId === reg.id) return false;
    setUpdatingStatusId(reg.id);
    const loadingToast = toast.loading(
      newStatus === 'verified' ? 'Verifying payment...' : 'Updating payment status...'
    );

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Admin session expired. Please log in again.', { id: loadingToast });
        return false;
      }

      const updateFields = { payment_status: newStatus };
      if (paymentReceivedText !== undefined) {
        updateFields.payment_received = paymentReceivedText;
      }

      const { data: updatedRow, error } = await updateRegistrationRecord(reg.id, updateFields);

      if (error) {
        toast.error(`Failed to update status: ${error}`, { id: loadingToast });
        return false;
      }

      setRegistrations((prev) =>
        prev.map((item) =>
          item.id === reg.id
            ? { ...updatedRow, startDate: item.startDate, endDate: item.endDate }
            : item
        )
      );
      toast.success(
        newStatus === 'verified'
          ? `Payment verified (Received: ${paymentReceivedText})`
          : `Payment marked as ${newStatus}`,
        { id: loadingToast }
      );
      return true;
    } catch (err) {
      console.error('Error updating payment status:', err);
      toast.error('Unexpected error while updating payment status', { id: loadingToast });
      return false;
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handlePaymentStatusChange = async (reg, newStatus) => {
    if (updatingStatusId === reg.id) return;
    if (newStatus === 'verified') {
      setVerifyModalReg(reg);
      setVerifyAmountInput(reg.payment_received ? String(reg.payment_received) : '');
      return;
    }
    await commitPaymentStatusUpdate(reg, newStatus);
  };

  const closeVerifyModal = () => {
    if (updatingStatusId) return;
    setVerifyModalReg(null);
    setVerifyAmountInput('');
  };

  const handleVerifyConfirmSubmit = async (e) => {
    e.preventDefault();
    if (!verifyModalReg || updatingStatusId === verifyModalReg.id) return;

    const trimmedReceived = verifyAmountInput.trim();
    if (!trimmedReceived) {
      toast.error('Please enter the received payment amount');
      return;
    }

    const ok = await commitPaymentStatusUpdate(verifyModalReg, 'verified', trimmedReceived);
    if (ok) {
      setVerifyModalReg(null);
      setVerifyAmountInput('');
    }
  };

  const openSecureDocument = async (url, title) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error('Admin session required to access documents');
      return;
    }
    setSelectedImage({ url, title });
  };

  const closeEditModal = () => {
    if (isSavingEdit) return;
    setEditingReg(null);
    setEditForm({});
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingReg || isSavingEdit) return;

    const parsedAge = Number.parseInt(editForm.age, 10);
    if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      toast.error('Please enter a valid age between 1 and 120');
      return;
    }

    const trimmedName = editForm.name.trim();
    const trimmedEmail = editForm.email.trim();
    const trimmedWhatsapp = editForm.whatsapp.trim();
    const trimmedEmergency = editForm.emergency_contact.trim();
    const trimmedPickup = editForm.pickup_drop.trim();
    const trimmedTxn = editForm.transaction_no.trim();
    const trimmedPaymentReceived = String(editForm.payment_received || '').trim();

    if (!trimmedName || !trimmedEmail || !trimmedWhatsapp || !trimmedEmergency || !trimmedPickup || !trimmedTxn) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (editForm.payment_status === 'verified' && !trimmedPaymentReceived) {
      toast.error('Please enter the received payment amount before marking Verified');
      return;
    }

    setIsSavingEdit(true);
    const loadingToast = toast.loading('Saving changes...');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Admin session expired. Please log in again.', { id: loadingToast });
        return;
      }

      const isCarnivalRow = editingReg.trip_type === 'inter_iit_2.0';
      const payload = {
        name: trimmedName,
        age: parsedAge,
        gender: editForm.gender,
        blood_group: editForm.blood_group || null,
        email: trimmedEmail,
        whatsapp: trimmedWhatsapp,
        emergency_contact: trimmedEmergency,
        course: editForm.course,
        institution: editForm.institution.trim(),
        department: editForm.department.trim(),
        roll_number: editForm.roll_number.trim(),
        pickup_drop: trimmedPickup,
        medical_issue: editForm.medical_issue.trim() || 'None',
        friends_joining: editForm.friends_joining.trim() || 'None',
        transaction_no: trimmedTxn,
        ...(isCarnivalRow || editingReg.payment_status != null || editingReg.payment_received != null
          ? {
              payment_status: editForm.payment_status || 'pending',
              payment_received: trimmedPaymentReceived || null,
            }
          : {}),
        ...(isCarnivalRow
          ? {
            campus_name: editForm.campus_name.trim(),
            college_email: editForm.college_email.trim(),
            tshirt_size: editForm.tshirt_size || null,
            hobbies: editForm.hobbies.trim(),
            games: editForm.games.trim(),
            referral_code: editForm.referral_code.trim() || null,
          }
          : {}),

      };

      const { data: updatedRow, error } = await updateRegistrationRecord(editingReg.id, payload);
      if (error) {
        toast.error(`Failed to update: ${error}`, { id: loadingToast });
        return;
      }

      setRegistrations(prev =>
        prev.map(item =>
          item.id === editingReg.id
            ? { ...updatedRow, startDate: item.startDate, endDate: item.endDate }
            : item
        )
      );
      toast.success('Registration updated successfully', { id: loadingToast });
      setEditingReg(null);
      setEditForm({});
    } catch (err) {
      console.error('Error saving registration edit:', err);
      toast.error('Unexpected error while updating registration', { id: loadingToast });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleExportPDF = async (reg) => {
    if (exportingId === reg.id) return;
    setExportingId(reg.id);
    const loadingToast = toast.loading('Generating registration PDF...');

    try {
      const [{ default: jsPDF }, { default: autoTable }, logoImg, paymentImg, adharImg, collegeIdImg, passportPhotoImg] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
        loadImageForPdf('/image.png', { isLogo: true }),
        loadImageForPdf(getPdfSafeImageUrl(reg.payment_screenshot)),
        loadImageForPdf(getPdfSafeImageUrl(reg.adhar_id)),
        loadImageForPdf(getPdfSafeImageUrl(reg.college_id_card)),
        loadImageForPdf(getPdfSafeImageUrl(reg.passport_photo)),
      ]);

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;

      if (logoImg) {
        doc.addImage(logoImg.dataUrl, 'PNG', 15, 10, 28, 28, 'logo', 'FAST');
      }

      doc.setFontSize(20);
      doc.setTextColor(14, 165, 233);
      doc.text('Suhane Safar', 95, 19, { align: 'center' });

      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text('Registration Details', 95, 27, { align: 'center' });

      doc.setFontSize(8.5);
      doc.text(`Exported: ${formatDateIST(new Date().toISOString())}`, 95, 34, { align: 'center' });

      doc.setFontSize(8);
      doc.setTextColor(80, 80, 80);
      doc.text('IIT Roorkee, Roorkee, Uttarakhand,', 195, 14, { align: 'right' });
      doc.text('6267598807,', 195, 19, { align: 'right' });
      doc.text('IIT Delhi, Hauz Khas, New Delhi,', 195, 25, { align: 'right' });
      doc.text('9635181037', 195, 30, { align: 'right' });

      doc.setDrawColor(180, 180, 180);
      doc.line(15, 42, 195, 42);

      // Trip Details
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('Trip Details', 20, 51);

      autoTable(doc, {
        startY: 56,
        head: [['Trip Name', 'Type', 'Start Date', 'End Date', 'Registered At']],
        body: [
          [
            reg.trip_title || 'N/A',
            getTripTypeLabel(reg.trip_type),
            formatTripDate(reg.startDate),
            formatTripDate(reg.endDate),
            formatDateIST(reg.created_at),
          ],
        ],
        theme: 'grid',
        headStyles: { fillColor: [14, 165, 233] },
        styles: { fontSize: 9 },
      });

      const finalY = doc.lastAutoTable.finalY || 80;
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('Traveler & Registration Information', 20, finalY + 13);

      autoTable(doc, {
        startY: finalY + 18,
        body: [
          ['Registration ID', reg.registration_code || String(reg.id ?? 'N/A')],
          ['Record UUID', String(reg.id ?? 'N/A')],
          ['Full Name', reg.name || 'N/A'],
          ['Age / Gender', `${reg.age ?? 'N/A'} / ${reg.gender || 'N/A'}`],
          ['Blood Group', reg.blood_group || 'N/A'],
          ['Email', reg.email || 'N/A'],
          ...(reg.college_email ? [['College ID Email', reg.college_email]] : []),
          ['WhatsApp', reg.whatsapp || 'N/A'],
          ['Emergency Contact', reg.emergency_contact || 'N/A'],
          ['Course', reg.course || 'N/A'],
          ['College / Company', reg.institution || 'N/A'],
          ...(reg.campus_name ? [['Campus Name', reg.campus_name]] : []),
          ['Department & Year', reg.department || 'N/A'],
          ['Roll Number', reg.roll_number || 'N/A'],
          ...(reg.tshirt_size ? [['T-Shirt Size', reg.tshirt_size]] : []),
          ...(reg.hobbies ? [['Hobbies', reg.hobbies]] : []),
          ...(reg.games ? [['Games / Activities', reg.games]] : []),
          ...(reg.referral_code ? [['Referral Code', reg.referral_code]] : []),
          ['Pickup / Drop Location', reg.pickup_drop || 'N/A'],
          ['Medical Issues', reg.medical_issue || 'None'],
          ['Friends Joining', reg.friends_joining || 'None'],
          ['Transaction No.', reg.transaction_no || 'N/A'],
          ['Payment Status', (reg.payment_status || 'pending').toUpperCase()],
          ...(reg.payment_received ? [['Payment Received', String(reg.payment_received)]] : []),
        ],
        theme: 'striped',
        styles: { fontSize: 9 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
      });

      const appendDocumentPage = (title, subtitle, imageObj, rawUrl) => {
        if (!rawUrl && !imageObj) return;
        doc.addPage();
        doc.setFontSize(16);
        doc.setTextColor(14, 165, 233);
        doc.text(title, 15, 20);

        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(subtitle, 15, 27);

        doc.setDrawColor(200, 200, 200);
        doc.line(15, 32, 195, 32);

        if (imageObj) {
          const startY = 38;
          const maxW = 175;
          const maxH = pageHeight - startY - 25;
          const aspect = imageObj.width / imageObj.height;
          let renderW = maxW;
          let renderH = renderW / aspect;
          if (renderH > maxH) {
            renderH = maxH;
            renderW = renderH * aspect;
          }
          const renderX = (pageWidth - renderW) / 2;

          doc.setDrawColor(210, 210, 210);
          doc.rect(renderX - 0.5, startY - 0.5, renderW + 1, renderH + 1);
          doc.addImage(imageObj.dataUrl, 'JPEG', renderX, startY, renderW, renderH, undefined, 'MEDIUM');
        } else if (rawUrl) {
          doc.setFontSize(10);
          doc.setTextColor(60, 60, 60);
          doc.text('Image preview unavailable offline. Open URL:', 15, 45);
          doc.setTextColor(14, 165, 233);
          doc.textWithLink(rawUrl, 15, 53, { url: rawUrl, maxWidth: 180 });
        }
      };

      appendDocumentPage(
        'Payment Screenshot',
        `Transaction No: ${reg.transaction_no || 'N/A'}`,
        paymentImg,
        reg.payment_screenshot
      );
      appendDocumentPage(
        'Aadhaar / Valid ID Proof',
        `Traveler: ${reg.name || 'N/A'}`,
        adharImg,
        reg.adhar_id
      );
      appendDocumentPage(
        'College ID Card',
        `Traveler: ${reg.name || 'N/A'} (${reg.campus_name || reg.institution || 'N/A'})`,
        collegeIdImg,
        reg.college_id_card
      );
      appendDocumentPage(
        'Passport Size Photo',
        `Traveler: ${reg.name || 'N/A'} (${reg.campus_name || reg.institution || 'N/A'})`,
        passportPhotoImg,
        reg.passport_photo
      );

      const totalPages = doc.getNumberOfPages();
      for (let page = 1; page <= totalPages; page += 1) {
        doc.setPage(page);
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(
          `Suhane Safar • Page ${page} of ${totalPages}`,
          pageWidth / 2,
          pageHeight - 12,
          { align: 'center' }
        );
      }

      doc.save(`Registration_${sanitizeFileName(reg.name)}_${sanitizeFileName(reg.trip_title)}.pdf`);
      toast.success('Registration PDF exported', { id: loadingToast });
    } catch (err) {
      console.error('Error exporting registration PDF:', err);
      toast.error('Failed to export registration PDF', { id: loadingToast });
    } finally {
      setExportingId(null);
    }
  };

  const handleExportAllCSV = () => {
    const targetRows = filteredRegistrations.length ? filteredRegistrations : registrations;
    if (!targetRows.length) {
      toast.error('No registrations to export');
      return;
    }

    const headers = [
      'ID',
      'Registration ID',
      'Trip Type',
      'Trip Title',
      'Start Date',
      'End Date',
      'Registered At (IST)',
      'Name',
      'Age',
      'Gender',
      'Blood Group',
      'Email',
      'College ID Email',
      'WhatsApp',
      'Emergency Contact',
      'Course',
      'Institution',
      'Campus Name',
      'Department',
      'Roll Number',
      'T-Shirt Size',
      'Hobbies',
      'Games',
      'Referral Code',
      'Pickup/Drop',
      'Medical Issues',
      'Friends Joining',
      'Transaction No',
      'Payment Status',
      'Payment Received',
      'Payment Screenshot URL',
      'Aadhaar/ID URL',
      'College ID URL',
      'Passport Photo URL',
    ];

    const rows = targetRows.map((reg) => [
      reg.id,
      reg.registration_code || '',
      reg.trip_type,
      reg.trip_title,
      formatTripDate(reg.startDate),
      formatTripDate(reg.endDate),
      formatDateIST(reg.created_at),
      reg.name,
      reg.age,
      reg.gender,
      reg.blood_group,
      reg.email,
      reg.college_email || '',
      reg.whatsapp,
      reg.emergency_contact,
      reg.course,
      reg.institution,
      reg.campus_name || '',
      reg.department,
      reg.roll_number,
      reg.tshirt_size || '',
      reg.hobbies || '',
      reg.games || '',
      reg.referral_code || '',
      reg.pickup_drop,
      reg.medical_issue,
      reg.friends_joining,
      reg.transaction_no,
      reg.payment_status || 'pending',
      reg.payment_received || '',
      reg.payment_screenshot,
      reg.adhar_id,
      reg.college_id_card || '',
      reg.passport_photo || '',
    ]);

    const csvContent =
      '\uFEFF' +
      [
        headers.map((h) => escapeCsvCell(h)).join(','),
        ...rows.map((row) =>
          row
            .map((cell, idx) =>
              escapeCsvCell(cell, { preserveDigits: DIGIT_PRESERVED_HEADERS.has(headers[idx]) })
            )
            .join(',')
        ),
      ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Suhane_Safar_Registrations_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${targetRows.length} registrations to CSV`);
  };

  const formatDateIST = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return dateFormatter.format(new Date(dateString));
    } catch {
      return 'Invalid Date';
    }
  };

  const formatTripDate = (dateString) => {
    if (!dateString) return 'TBA';
    const parsed = new Date(dateString);
    if (Number.isNaN(parsed.getTime())) return 'TBA';
    return tripDateFormatter.format(parsed);
  };

  const isNewRegistration = (reg) => {
    if (!lastViewedAt || !reg?.created_at) return false;
    const createdMs = new Date(reg.created_at).getTime();
    const lastViewedMs = new Date(lastViewedAt).getTime();
    if (Number.isNaN(createdMs) || Number.isNaN(lastViewedMs)) return false;
    return createdMs > lastViewedMs;
  };

  const newRegistrationsCount = registrations.filter(isNewRegistration).length;

  const filteredRegistrations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (typeFilter !== 'all' && reg.trip_type !== typeFilter) return false;
      if (!query) return true;
      return [
        reg.name,
        reg.registration_code,
        reg.trip_title,
        reg.campus_name,
        reg.institution,
        reg.email,
        reg.college_email,
        reg.whatsapp,
        reg.pickup_drop,
        reg.transaction_no,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(query));
    });
  }, [registrations, typeFilter, searchQuery]);

  const dashboardStats = useMemo(() => {
    const campusMap = new Map();
    const pickupMap = new Map();
    const statusCounts = { pending: 0, verified: 0, rejected: 0 };

    for (const reg of filteredRegistrations) {
      const campusKey = (reg.campus_name || reg.institution || 'Unspecified').trim() || 'Unspecified';
      campusMap.set(campusKey, (campusMap.get(campusKey) || 0) + 1);

      const pickupKey = (reg.pickup_drop || 'Unspecified').trim() || 'Unspecified';
      pickupMap.set(pickupKey, (pickupMap.get(pickupKey) || 0) + 1);

      const status = (reg.payment_status || 'pending').toLowerCase();
      if (status in statusCounts) statusCounts[status] += 1;
      else statusCounts.pending += 1;
    }

    return {
      campusCounts: Array.from(campusMap.entries()).sort((a, b) => b[1] - a[1]),
      pickupCounts: Array.from(pickupMap.entries()).sort((a, b) => b[1] - a[1]),
      statusCounts,
    };
  }, [filteredRegistrations]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center py-6 px-4 sm:px-6">
      <div
        className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"
        onClick={onClose}
      ></div>

      <div className="relative w-full max-w-6xl bg-slate-900 border border-sky-500/30 rounded-2xl shadow-2xl flex flex-col h-full max-h-[95vh] overflow-hidden">

        {/* Header */}
        <div className="bg-slate-800/80 px-4 sm:px-6 py-4 flex flex-wrap justify-between items-center gap-3 border-b border-white/5 shrink-0 z-10 shadow-md">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-white to-sky-300 bg-clip-text text-transparent">
              Admin Registrations Dashboard
            </h2>
            <p className="text-sky-400 text-xs sm:text-sm font-medium mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              {newRegistrationsCount > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    New: {newRegistrationsCount}
                  </span>
                  <span className="text-slate-400">Showing: {filteredRegistrations.length} / {registrations.length}</span>
                </>
              ) : (
                <span>Showing: {filteredRegistrations.length} / {registrations.length}</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
            <button
              onClick={() => setShowAnalytics((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors"
              title="Toggle campus and pickup counts"
            >
              <FaChartBar size={12} /> {showAnalytics ? 'Hide Stats' : 'Show Stats'}
            </button>
            {registrations.length > 0 && (
              <button
                onClick={handleExportAllCSV}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-lg transition-colors"
                title="Export filtered registrations to CSV"
              >
                <FaDownload size={12} /> Export CSV
              </button>
            )}
            <button
              onClick={loadRegistrations}
              className="text-xs sm:text-sm font-semibold text-sky-400 hover:text-white transition-colors px-2 py-1"
            >
              Refresh
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors p-2 bg-slate-800 rounded-full hover:bg-slate-700"
            >
              <FaTimes size={18} />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-slate-900/95 px-4 sm:px-6 py-3 border-b border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'inter_iit_2.0', label: 'Inter IIT 2.0' },
              { key: 'adventure', label: 'Adventures' },
              { key: 'community', label: 'Community' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${typeFilter === tab.key
                  ? 'bg-sky-500 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, campus, txn..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950/70 pl-8 pr-3 py-1.5 text-xs sm:text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-sky-500/50 scrollbar-track-transparent p-4 sm:p-6 space-y-6">
          {/* Campus-wise, Pickup-wise & Payment Status Analytics */}
          {!isLoading && registrations.length > 0 && showAnalytics && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-700/80 bg-slate-800/40 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2.5">
                  Campus-wise Counts {typeFilter === 'inter_iit_2.0' ? '(Limit: 20 / campus)' : ''}
                </h4>
                <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                  {dashboardStats.campusCounts.map(([campus, count]) => (
                    <span
                      key={campus}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs border ${typeFilter === 'inter_iit_2.0' && count >= 20
                        ? 'bg-red-500/15 border-red-500/40 text-red-300'
                        : 'bg-slate-900/70 border-slate-700 text-slate-200'
                        }`}
                    >
                      <span className="truncate max-w-[140px]">{campus}</span>
                      <span className="font-bold text-sky-400">
                        {typeFilter === 'inter_iit_2.0' ? `${count}/20` : count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-700/80 bg-slate-800/40 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2.5">
                  Pickup-wise Counts
                </h4>
                <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                  {dashboardStats.pickupCounts.map(([pickup, count]) => (
                    <span
                      key={pickup}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/70 border border-slate-700 px-2.5 py-1 text-xs text-slate-200"
                    >
                      <span className="truncate max-w-[140px]">{pickup}</span>
                      <span className="font-bold text-emerald-400">{count}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-700/80 bg-slate-800/40 p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2.5">
                    Payment Verification Summary
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2">
                      <p className="text-base font-black text-emerald-400">{dashboardStats.statusCounts.verified}</p>
                      <p className="text-[10px] uppercase text-emerald-200">Verified</p>
                    </div>
                    <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2">
                      <p className="text-base font-black text-amber-400">{dashboardStats.statusCounts.pending}</p>
                      <p className="text-[10px] uppercase text-amber-200">Pending</p>
                    </div>
                    <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2">
                      <p className="text-base font-black text-red-400">{dashboardStats.statusCounts.rejected}</p>
                      <p className="text-[10px] uppercase text-red-200">Rejected</p>
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <FaShieldAlt className="text-sky-400 shrink-0" />
                  Admin-protected document access &amp; verification retention
                </p>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <p className="text-lg font-semibold">No matching registrations found.</p>
              <p className="text-sm mt-1">Adjust filters or wait for new bookings.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredRegistrations.map((reg) => {
                const isNew = isNewRegistration(reg);
                const statusMeta = getPaymentStatusMeta(reg.payment_status);
                return (
                  <div
                    key={reg.id}
                    className={`bg-slate-800/50 border rounded-xl p-5 flex flex-col transition-colors ${isNew
                      ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.12)]'
                      : 'border-slate-700 hover:border-sky-500/50'
                      }`}
                  >

                    {/* Trip Header */}
                    <div className="flex justify-between items-start mb-3 border-b border-slate-700/50 pb-3">
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${getTripTypeBadgeClass(reg.trip_type)}`}>
                            {reg.trip_type}
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                          {isNew && (
                            <span className="relative inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md animate-pulse">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                              </span>
                              NEW
                            </span>
                          )}
                        </div>
                        {reg.registration_code && (
                          <p className="mt-1.5 inline-block rounded bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300 border border-sky-500/30">
                            ID: {reg.registration_code}
                          </p>
                        )}
                        <h3 className="text-lg font-bold text-white mt-1 leading-tight">{reg.trip_title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Registered: {formatDateIST(reg.created_at)}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-sky-300 mt-1.5">
                          <span>Start: <span className="text-white font-medium">{formatTripDate(reg.startDate)}</span></span>
                          <span>End: <span className="text-white font-medium">{formatTripDate(reg.endDate)}</span></span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleExportPDF(reg)}
                          disabled={exportingId === reg.id}
                          className="text-slate-400 hover:text-sky-400 transition-colors p-1.5 hover:bg-slate-800 rounded-md disabled:opacity-50"
                          title="Export Registration PDF"
                          aria-label="Export Registration PDF"
                        >
                          {exportingId === reg.id ? (
                            <div className="w-3.5 h-3.5 border-2 border-sky-400/30 border-t-sky-400 rounded-full animate-spin" />
                          ) : (
                            <FaFileExport size={14} />
                          )}
                        </button>
                        <button
                          onClick={() => openEditModal(reg)}
                          className="text-slate-400 hover:text-amber-400 transition-colors p-1.5 hover:bg-slate-800 rounded-md"
                          title="Edit Registration"
                          aria-label="Edit Registration"
                        >
                          <FaEdit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(reg.id)}
                          disabled={deletingId === reg.id}
                          className="text-slate-500 hover:text-red-400 transition-colors p-1.5 hover:bg-slate-800 rounded-md disabled:opacity-50"
                          title="Delete Registration"
                          aria-label="Delete Registration"
                        >
                          <FaTrash size={14} />
                        </button>
                      </div>
                    </div>

                    {/* User Details */}
                    <div className="space-y-2 flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Name:</span>
                        <span className="text-white font-medium">{reg.name}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Age / Gender:</span>
                        <span className="text-white">{reg.age} / {reg.gender}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Blood Group:</span>
                        <span className="text-white">{reg.blood_group || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Email:</span>
                        <span className="text-sky-300 truncate ml-2">{reg.email}</span>
                      </div>
                      <div className="flex justify-between text-sm items-center">
                        <span className="text-slate-400">WhatsApp:</span>
                        <a href={`https://wa.me/${reg.whatsapp ? reg.whatsapp.replace(/\D/g, '') : ''}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-green-400 hover:text-green-300">
                          <FaWhatsapp /> {reg.whatsapp || 'N/A'}
                        </a>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Emergency:</span>
                        <span className="text-white">{reg.emergency_contact}</span>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-700/50">
                        <div className="flex flex-col gap-0.5 text-xs">
                          <span className="text-slate-400">Institution: <span className="text-slate-300">{[reg.institution, reg.course ? `(${reg.course})` : ''].filter(Boolean).join(' ') || 'N/A'}</span></span>
                          {reg.campus_name && (
                            <span className="text-slate-400">Campus: <span className="text-slate-300">{reg.campus_name}</span></span>
                          )}
                          {reg.college_email && (
                            <span className="text-slate-400 truncate">College Email: <span className="text-sky-300">{reg.college_email}</span></span>
                          )}
                          <span className="text-slate-400">Dept/Year: <span className="text-slate-300">{reg.department || 'N/A'}</span></span>
                          <span className="text-slate-400">Roll No: <span className="text-slate-300">{reg.roll_number || 'N/A'}</span></span>
                          <span className="text-slate-400">Pickup: <span className="text-slate-300 font-medium">{reg.pickup_drop}</span></span>
                          {reg.tshirt_size && (
                            <span className="text-slate-400">T-Shirt Size: <span className="text-sky-300 font-semibold">{reg.tshirt_size}</span></span>
                          )}
                          {reg.hobbies && (
                            <span className="text-slate-400">Hobbies: <span className="text-slate-300">{reg.hobbies}</span></span>
                          )}
                          {reg.games && (
                            <span className="text-slate-400">Games: <span className="text-slate-300">{reg.games}</span></span>
                          )}
                          {reg.referral_code && (
                            <span className="text-slate-400">Referral: <span className="text-amber-300">{reg.referral_code}</span></span>
                          )}
                          <span className="text-slate-400">Medical: <span className="text-slate-300">{reg.medical_issue || 'None'}</span></span>
                          <span className="text-slate-400">Friends: <span className="text-slate-300">{reg.friends_joining || 'None'}</span></span>
                        </div>
                      </div>
                    </div>

                    {/* Payment & ID Info */}
                    <div className="mt-4 pt-3 border-t border-sky-500/20">
                      <div className="flex justify-between items-center mb-2 gap-2">
                        <span className="text-xs text-slate-400">Transaction No:</span>
                        <span className="text-xs font-mono text-yellow-400 truncate">{reg.transaction_no}</span>
                      </div>
                      <div className="flex justify-between items-center mb-2 gap-2">
                        <span className="text-xs text-slate-400">Payment Status:</span>
                        <select
                          value={(reg.payment_status || 'pending').toLowerCase()}
                          disabled={updatingStatusId === reg.id}
                          onChange={(e) => handlePaymentStatusChange(reg, e.target.value)}
                          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-semibold text-white focus:border-sky-500 focus:outline-none disabled:opacity-50"
                        >
                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                      {reg.payment_received && (
                        <div className="flex justify-between items-center mb-3 gap-2">
                          <span className="text-xs text-slate-400">Payment Received:</span>
                          <span className="text-xs font-bold text-emerald-300 truncate">{reg.payment_received}</span>
                        </div>
                      )}
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => openSecureDocument(reg.payment_screenshot, 'Payment Screenshot')}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-sky-500/10 border border-slate-700 hover:border-sky-500/50 rounded-lg text-sm font-medium text-sky-400 transition-colors"
                        >
                          <FaExternalLinkAlt size={12} /> View Payment Screenshot
                        </button>
                        {reg.adhar_id && (
                          <button
                            onClick={() => openSecureDocument(reg.adhar_id, 'Aadhaar / ID Proof')}
                            className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-emerald-500/10 border border-slate-700 hover:border-emerald-500/50 rounded-lg text-sm font-medium text-emerald-400 transition-colors"
                          >
                            <FaExternalLinkAlt size={12} /> View Aadhaar / ID
                          </button>
                        )}
                        {reg.college_id_card && (
                          <button
                            onClick={() => openSecureDocument(reg.college_id_card, 'College ID Card')}
                            className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-indigo-500/10 border border-slate-700 hover:border-indigo-500/50 rounded-lg text-sm font-medium text-indigo-300 transition-colors"
                          >
                            <FaExternalLinkAlt size={12} /> View College ID
                          </button>
                        )}
                        {reg.passport_photo && (
                          <button
                            onClick={() => openSecureDocument(reg.passport_photo, 'Passport Photo')}
                            className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-purple-500/10 border border-slate-700 hover:border-purple-500/50 rounded-lg text-sm font-medium text-purple-300 transition-colors"
                          >
                            <FaExternalLinkAlt size={12} /> View Passport Photo
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Registration Modal */}
      {editingReg && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={closeEditModal}
        >
          <div
            className="relative w-full max-w-2xl bg-slate-900 border border-sky-500/30 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800/80 px-6 py-4 flex justify-between items-center border-b border-white/10 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-white">Edit Registration</h3>
                <p className="text-xs text-sky-400 mt-0.5">{editingReg.trip_title}</p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={isSavingEdit}
                className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-700 disabled:opacity-50"
              >
                <FaTimes size={18} />
              </button>
            </div>

            <form id="edit-registration-form" onSubmit={handleEditSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Full Name *</label>
                  <input required type="text" name="name" value={editForm.name} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase">Age *</label>
                    <input required type="number" min="1" max="120" name="age" value={editForm.age} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase">Gender *</label>
                    <select required name="gender" value={editForm.gender} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none">
                      <option value="" disabled>Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                      <option value="Other">Other</option>
                      {editForm.gender && !['Male', 'Female', 'Prefer not to say', 'Other'].includes(editForm.gender) && (
                        <option value={editForm.gender}>{editForm.gender}</option>
                      )}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Email *</label>
                  <input required type="email" name="email" value={editForm.email} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Blood Group</label>
                  <select name="blood_group" value={editForm.blood_group} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none">
                    <option value="">Select</option>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">WhatsApp *</label>
                  <input required type="tel" name="whatsapp" value={editForm.whatsapp} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Emergency Contact *</label>
                  <input required type="tel" name="emergency_contact" value={editForm.emergency_contact} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Course</label>
                  <select name="course" value={editForm.course} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none">
                    <option value="">Select</option>
                    <option value="UG">UG (Undergraduate)</option>
                    <option value="PG">PG (Postgraduate)</option>
                    <option value="Ph-D">Ph-D</option>
                    <option value="Other">Other / Working Professional</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">College / Company</label>
                  <input type="text" name="institution" value={editForm.institution} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Department & Year</label>
                  <input type="text" name="department" value={editForm.department} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Roll Number</label>
                  <input type="text" name="roll_number" value={editForm.roll_number} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Pickup / Drop Location *</label>
                  <input required type="text" name="pickup_drop" value={editForm.pickup_drop} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Transaction Number *</label>
                  <input required type="text" name="transaction_no" value={editForm.transaction_no} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Medical Issues</label>
                  <input type="text" name="medical_issue" value={editForm.medical_issue} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 text-xs font-bold uppercase">Friends Joining</label>
                  <input type="text" name="friends_joining" value={editForm.friends_joining} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                </div>
              </div>

              {(editingReg.trip_type === 'inter_iit_2.0' || editingReg.payment_status != null || editingReg.payment_received != null) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase">Payment Status</label>
                    <select name="payment_status" value={editForm.payment_status} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none">
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-300 text-xs font-bold uppercase">
                      Payment Received {editForm.payment_status === 'verified' ? '*' : ''}
                    </label>
                    <input
                      type="text"
                      name="payment_received"
                      value={editForm.payment_received || ''}
                      onChange={handleEditChange}
                      placeholder="e.g. 2000, 7500, 8000"
                      className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {editingReg.trip_type === 'inter_iit_2.0' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">Campus Name</label>
                      <input type="text" name="campus_name" value={editForm.campus_name} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">College ID Email</label>
                      <input type="email" name="college_email" value={editForm.college_email} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">T-Shirt Size</label>
                      <select
                        name="tshirt_size"
                        value={editForm.tshirt_size || ''}
                        onChange={handleEditChange}
                        className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        <option value="">Not Set</option>
                        <option value="S">S</option>
                        <option value="M">M</option>
                        <option value="L">L</option>
                        <option value="XL">XL</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">Hobbies</label>
                      <input type="text" name="hobbies" value={editForm.hobbies} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">Referral Code</label>
                      <input type="text" name="referral_code" value={editForm.referral_code} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 text-xs font-bold uppercase">Games / Activities</label>
                      <input type="text" name="games" value={editForm.games} onChange={handleEditChange} className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
                    </div>
                  </div>
                </>
              )}
            </form>

            <div className="bg-slate-800/80 px-6 py-3.5 flex justify-end gap-3 border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={closeEditModal}
                disabled={isSavingEdit}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-registration-form"
                disabled={isSavingEdit}
                className="px-5 py-2 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-white transition-colors disabled:opacity-50"
              >
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )
      }

      {/* Verify Payment Received Amount Popup */}
      {verifyModalReg && (
        <div
          className="fixed inset-0 z-[135] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeVerifyModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-emerald-500/35 bg-slate-900 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <FaCheckCircle className="text-emerald-400" size={18} />
                <h3 className="text-base sm:text-lg font-bold">Verify Payment</h3>
              </div>
              <button
                type="button"
                disabled={updatingStatusId === verifyModalReg.id}
                onClick={closeVerifyModal}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close verify payment modal"
              >
                <FaTimes size={16} />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs space-y-1">
              <p className="text-slate-300">
                Traveler: <span className="font-bold text-white">{verifyModalReg.name}</span>
              </p>
              <p className="text-slate-400">
                Trip: <span className="text-sky-300 font-medium">{verifyModalReg.trip_title}</span>
              </p>
              <p className="text-slate-400">
                Txn ID: <span className="font-mono text-yellow-300">{verifyModalReg.transaction_no || 'N/A'}</span>
              </p>
            </div>

            <form onSubmit={handleVerifyConfirmSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Payment Received Amount *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={verifyAmountInput}
                  onChange={(e) => setVerifyAmountInput(e.target.value)}
                  placeholder="Enter received amount (e.g. 2000, 7500, 8000)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['2000', '7500', '8000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setVerifyAmountInput(preset)}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 transition-colors"
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={updatingStatusId === verifyModalReg.id}
                  onClick={closeVerifyModal}
                  className="rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatusId === verifyModalReg.id}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs sm:text-sm font-bold text-white shadow disabled:opacity-50"
                >
                  {updatingStatusId === verifyModalReg.id ? 'Verifying...' : 'Confirm & Verify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Popup Overlay */}
      {
        selectedImage && (
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/90 p-4 sm:p-8"
            onClick={() => setSelectedImage(null)}
          >
            <div className="relative max-w-3xl max-h-[90vh] w-full flex flex-col items-center justify-center gap-3" onClick={e => e.stopPropagation()}>
              <div className="w-full flex items-center justify-between text-white">
                <span className="text-sm font-semibold text-slate-200">{selectedImage.title}</span>
                <div className="flex items-center gap-3">
                  <a
                    href={selectedImage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-400 hover:text-sky-300 underline"
                  >
                    Open Original
                  </a>
                  <button
                    className="text-white hover:text-red-400 transition-colors p-1"
                    onClick={() => setSelectedImage(null)}
                  >
                    <FaTimes size={24} />
                  </button>
                </div>
              </div>
              <img
                src={getBrowserSafeImageUrl(selectedImage.url, { width: 1400 })}
                alt={selectedImage.title}
                className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/10"
              />
            </div>
          </div>
        )
      }
    </div >
  );
};

export default RegistrationsAdminModal;
