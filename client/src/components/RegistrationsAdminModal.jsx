import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabaseClient';
import {
  fetchAllRegistrations,
  deleteRegistrationRecord,
  updateRegistrationRecord,
  fetchAdventures,
  fetchCommunityTrips,
} from '../api/events';
import {
  FaTimes,
  FaTrash,
  FaExternalLinkAlt,
  FaWhatsapp,
  FaFileExport,
  FaEdit,
  FaDownload,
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

const DIGIT_PRESERVED_CSV_INDICES = new Set([11, 12, 16, 20]);

const getJpegForPdfUrl = (url) => {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', '/upload/f_jpg,q_85/');
  }
  return url;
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
  const [editingReg, setEditingReg] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);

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
    });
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

    if (!trimmedName || !trimmedEmail || !trimmedWhatsapp || !trimmedEmergency || !trimmedPickup || !trimmedTxn) {
      toast.error('Please fill in all required fields');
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
      const [{ default: jsPDF }, { default: autoTable }, logoImg, paymentImg, adharImg] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
        loadImageForPdf('/image.png', { isLogo: true }),
        loadImageForPdf(getJpegForPdfUrl(reg.payment_screenshot)),
        loadImageForPdf(getJpegForPdfUrl(reg.adhar_id)),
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
          ['Registration ID', String(reg.id ?? 'N/A')],
          ['Full Name', reg.name || 'N/A'],
          ['Age / Gender', `${reg.age ?? 'N/A'} / ${reg.gender || 'N/A'}`],
          ['Blood Group', reg.blood_group || 'N/A'],
          ['Email', reg.email || 'N/A'],
          ['WhatsApp', reg.whatsapp || 'N/A'],
          ['Emergency Contact', reg.emergency_contact || 'N/A'],
          ['Course', reg.course || 'N/A'],
          ['College / Company', reg.institution || 'N/A'],
          ['Department & Year', reg.department || 'N/A'],
          ['Roll Number', reg.roll_number || 'N/A'],
          ['Pickup / Drop Location', reg.pickup_drop || 'N/A'],
          ['Medical Issues', reg.medical_issue || 'None'],
          ['Friends Joining', reg.friends_joining || 'None'],
          ['Transaction No.', reg.transaction_no || 'N/A'],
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
    if (!registrations.length) {
      toast.error('No registrations to export');
      return;
    }

    const headers = [
      'ID',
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
      'WhatsApp',
      'Emergency Contact',
      'Course',
      'Institution',
      'Department',
      'Roll Number',
      'Pickup/Drop',
      'Medical Issues',
      'Friends Joining',
      'Transaction No',
      'Payment Screenshot URL',
      'Aadhaar/ID URL',
    ];

    const rows = registrations.map((reg) => [
      reg.id,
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
      reg.whatsapp,
      reg.emergency_contact,
      reg.course,
      reg.institution,
      reg.department,
      reg.roll_number,
      reg.pickup_drop,
      reg.medical_issue,
      reg.friends_joining,
      reg.transaction_no,
      reg.payment_screenshot,
      reg.adhar_id,
    ]);

    const csvContent =
      '\uFEFF' +
      [
        headers.map((h) => escapeCsvCell(h)).join(','),
        ...rows.map((row) =>
          row
            .map((cell, idx) =>
              escapeCsvCell(cell, { preserveDigits: DIGIT_PRESERVED_CSV_INDICES.has(idx) })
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
    toast.success(`Exported ${registrations.length} registrations to CSV`);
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

  const getDisplayImageUrl = (url) => {
    if (!url) return '';
    if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
      return url.replace('/upload/', '/upload/f_auto,q_auto/');
    }
    return url;
  };

  const isNewRegistration = (reg) => {
    if (!lastViewedAt || !reg?.created_at) return false;
    const createdMs = new Date(reg.created_at).getTime();
    const lastViewedMs = new Date(lastViewedAt).getTime();
    if (Number.isNaN(createdMs) || Number.isNaN(lastViewedMs)) return false;
    return createdMs > lastViewedMs;
  };

  const newRegistrationsCount = registrations.filter(isNewRegistration).length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center py-6 px-4 sm:px-6">
      <div
        className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"
        onClick={onClose}
      ></div>

      <div className="relative w-full max-w-6xl bg-slate-900 border border-sky-500/30 rounded-2xl shadow-2xl flex flex-col h-full max-h-[95vh] overflow-hidden">

        {/* Header */}
        <div className="bg-slate-800/80 px-6 py-4 flex justify-between items-center border-b border-white/5 shrink-0 z-10 shadow-md">
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-sky-300 bg-clip-text text-transparent">
              All Registrations
            </h2>
            <p className="text-sky-400 text-sm font-medium mt-1 flex items-center gap-3">
              {newRegistrationsCount > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    New Registrations: {newRegistrationsCount}
                  </span>
                  <span className="text-slate-400">Total: {registrations.length}</span>
                </>
              ) : (
                <span>Total Registrations: {registrations.length}</span>
              )}
            </p>
          </div>
          <div className="flex gap-3 sm:gap-4 items-center">
            {registrations.length > 0 && (
              <button
                onClick={handleExportAllCSV}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-lg transition-colors"
                title="Export all registrations to CSV"
              >
                <FaDownload size={12} /> Export CSV
              </button>
            )}
            <button
              onClick={loadRegistrations}
              className="text-sm font-semibold text-sky-400 hover:text-white transition-colors"
            >
              Refresh
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors p-2 bg-slate-800 rounded-full hover:bg-slate-700"
            >
              <FaTimes size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-sky-500/50 scrollbar-track-transparent p-6">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <p className="text-lg font-semibold">No registrations yet.</p>
              <p className="text-sm mt-1">When users book a trip, they will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {registrations.map((reg) => {
                const isNew = isNewRegistration(reg);
                return (
                <div
                  key={reg.id}
                  className={`bg-slate-800/50 border rounded-xl p-5 flex flex-col transition-colors ${
                    isNew
                      ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.12)]'
                      : 'border-slate-700 hover:border-sky-500/50'
                  }`}
                >

                  {/* Trip Header */}
                  <div className="flex justify-between items-start mb-3 border-b border-slate-700/50 pb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${getTripTypeBadgeClass(reg.trip_type)}`}>
                          {reg.trip_type}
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
                        <span className="text-slate-400">Dept/Year: <span className="text-slate-300">{reg.department || 'N/A'}</span></span>
                        <span className="text-slate-400">Roll No: <span className="text-slate-300">{reg.roll_number || 'N/A'}</span></span>
                        <span className="text-slate-400">Pickup: <span className="text-slate-300 font-medium">{reg.pickup_drop}</span></span>
                        <span className="text-slate-400">Medical: <span className="text-slate-300">{reg.medical_issue || 'None'}</span></span>
                        <span className="text-slate-400">Friends: <span className="text-slate-300">{reg.friends_joining || 'None'}</span></span>
                      </div>
                    </div>
                  </div>

                  {/* Payment & ID Info */}
                  <div className="mt-4 pt-3 border-t border-sky-500/20">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-slate-400">Transaction No:</span>
                      <span className="text-xs font-mono text-yellow-400">{reg.transaction_no}</span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => setSelectedImage({ url: reg.payment_screenshot, title: 'Payment Screenshot' })}
                        className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-sky-500/10 border border-slate-700 hover:border-sky-500/50 rounded-lg text-sm font-medium text-sky-400 transition-colors"
                      >
                        <FaExternalLinkAlt size={12} /> View Payment Screenshot
                      </button>
                      {reg.adhar_id && (
                        <button
                          onClick={() => setSelectedImage({ url: reg.adhar_id, title: 'Aadhaar / ID Proof' })}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-slate-950/50 hover:bg-emerald-500/10 border border-slate-700 hover:border-emerald-500/50 rounded-lg text-sm font-medium text-emerald-400 transition-colors"
                        >
                          <FaExternalLinkAlt size={12} /> View Aadhaar / ID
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
      )}

      {/* Image Popup Overlay */}
      {selectedImage && (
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
              src={getDisplayImageUrl(selectedImage.url)}
              alt={selectedImage.title}
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default RegistrationsAdminModal;
