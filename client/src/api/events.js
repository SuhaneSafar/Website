import { supabase } from '../supabaseClient';

/**
 * Fetch all upcoming adventures from Supabase
 */
export const fetchAdventures = async () => {
  try {
    const { data, error } = await supabase
      .from('upcoming_adventures')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return { adventures: data, error: null };
  } catch (error) {
    console.error('Error fetching adventures:', error);
    return { adventures: null, error: error.message };
  }
};

/**
 * Add a new adventure event to Supabase
 * @param {Object} eventData - Formatted object matching the upcoming_adventures schema
 */
export const addAdventure = async (eventData) => {
  try {
    const { data, error } = await supabase
      .from('upcoming_adventures')
      .insert([eventData])
      .select();

    if (error) {
      throw error;
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error adding adventure:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update an existing adventure event
 * @param {string|number} id - The id of the adventure
 * @param {Object} eventData - The fields to update
 */
export const updateAdventure = async (id, eventData) => {
  try {
    const { data, error } = await supabase
      .from('upcoming_adventures')
      .update(eventData)
      .eq('id', id)
      .select();

    if (error) {
      throw error;
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error updating adventure:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete an adventure event
 * @param {string|number} id - The id of the adventure to delete
 */
export const deleteAdventure = async (id) => {
  try {
    const { error } = await supabase
      .from('upcoming_adventures')
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return { error: null };
  } catch (error) {
    console.error('Error deleting adventure:', error);
    return { error: error.message };
  }
};

/**
 * Fetch all community trips from Supabase
 */
export const fetchCommunityTrips = async () => {
  try {
    const { data, error } = await supabase
      .from('community_trips')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return { trips: data, error: null };
  } catch (error) {
    console.error('Error fetching community trips:', error);
    return { trips: null, error: error.message };
  }
};

/**
 * Add a new community trip to Supabase
 */
export const addCommunityTrip = async (tripData) => {
  try {
    const { data, error } = await supabase
      .from('community_trips')
      .insert([tripData])
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error adding community trip:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update an existing community trip
 */
export const updateCommunityTrip = async (id, tripData) => {
  try {
    // Remove id from the update payload if it somehow sneaks in
    const { id: _, ...updateData } = tripData;
    const { data, error } = await supabase
      .from('community_trips')
      .update(updateData)
      .eq('id', id)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating community trip:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete a community trip
 */
export const deleteCommunityTrip = async (id) => {
  try {
    const { error } = await supabase
      .from('community_trips')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting community trip:', error);
    return { error: error.message };
  }
};

/**
 * Fetch all team members from Supabase
 */
export const fetchTeamMembers = async () => {
  try {
    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;
    return { members: data, error: null };
  } catch (error) {
    console.error('Error fetching team members:', error);
    return { members: null, error: error.message };
  }
};

/**
 * Add a new team member to Supabase
 */
export const addTeamMember = async (memberData) => {
  try {
    const { data, error } = await supabase
      .from('team_members')
      .insert(Array.isArray(memberData) ? memberData : [memberData])
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error adding team member:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update an existing team member
 */
export const updateTeamMember = async (id, memberData) => {
  try {
    const { id: _, ...updateData } = memberData;
    const { data, error } = await supabase
      .from('team_members')
      .update(updateData)
      .eq('id', id)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating team member:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete a team member
 */
export const deleteTeamMember = async (id) => {
  try {
    const { error } = await supabase
      .from('team_members')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting team member:', error);
    return { error: error.message };
  }
};

/**
 * Fetch all gallery images from Supabase
 */
export const fetchGallery = async () => {
  try {
    const { data, error } = await supabase
      .from('adventure_gallery')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;
    return { gallery: data, error: null };
  } catch (error) {
    console.error('Error fetching gallery:', error);
    return { gallery: null, error: error.message };
  }
};

/**
 * Add new gallery items to Supabase
 */
export const addGalleryItem = async (galleryData) => {
  try {
    const { data, error } = await supabase
      .from('adventure_gallery')
      .insert(Array.isArray(galleryData) ? galleryData : [galleryData])
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error adding gallery item:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update an existing gallery item
 */
export const updateGalleryItem = async (id, galleryData) => {
  try {
    const { id: _, ...updateData } = galleryData;
    const { data, error } = await supabase
      .from('adventure_gallery')
      .update(updateData)
      .eq('id', id)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating gallery item:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete a gallery item
 */
export const deleteGalleryItem = async (id) => {
  try {
    const { error } = await supabase
      .from('adventure_gallery')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting gallery item:', error);
    return { error: error.message };
  }
};

/**
 * Submit Feedback
 */
export const submitFeedback = async (feedbackData) => {
  try {
    const { error } = await supabase
      .from('feedback')
      .insert([feedbackData]);

    if (error) throw error;
    return { data: null, error: null };
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Fetch all feedback for Admins
 */
export const fetchAllFeedback = async () => {
  try {
    const { data, error } = await supabase
      .from('feedback')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching feedback:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete a feedback record
 */
export const deleteFeedbackRecord = async (id) => {
  try {
    const { error } = await supabase
      .from('feedback')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting feedback:', error);
    return { error: error.message };
  }
};

/**
 * Update a feedback record
 */
export const updateFeedbackRecord = async (id, updatedData) => {
  try {
    const { error } = await supabase
      .from('feedback')
      .update(updatedData)
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error updating feedback:', error);
    return { error: error.message };
  }
};

export const classifyInstituteCategory = (institutionText = '') => {
  const upper = String(institutionText).toUpperCase();
  if (/\bALUMNI\b/.test(upper)) return 'Alumni';
  if (/\bOTHER\s+COLLEGE\b/.test(upper)) return 'Other College';
  if (/\bIIIT\b/.test(upper)) return 'IIIT';
  if (/\bNIT\b/.test(upper)) return 'NIT';
  if (/\bIIM\b/.test(upper)) return 'IIM';
  if (/\bIIT\b/.test(upper)) return 'IIT';
  return null;
};

export const normalizeInstituteDisplayName = (institution = '', campusName = '') => {
  let raw = String(institution || '').trim() || String(campusName || '').trim();
  if (!raw) return '';

  raw = raw.replace(
    /^(IIIT|NIT|IIM|IIT|Alumni|Other College)\s*[-:]\s*/i,
    (_, prefix) => {
      const lower = prefix.toLowerCase();
      if (lower === 'alumni' || lower === 'other college') return '';
      return `${prefix.toUpperCase()} `;
    }
  );
  raw = raw.replace(/^(IIIT|NIT|IIM|IIT)\s+\1\b/i, (_, prefix) => prefix.toUpperCase());
  return raw.replace(/\s+/g, ' ').trim() || String(campusName || '').trim();
};

/**
 * Fetch the latest N Inter IIT Carnival 2.0 registrations (public-safe fields only).
 * Uses privacy-safe RPC first, falling back to scoped SELECT if permitted.
 */
export const fetchRecentCarnivalRegistrations = async (limit = 2) => {
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      'get_recent_carnival_registrations',
      { limit_count: limit }
    );
    if (!rpcError && Array.isArray(rpcData)) {
      return { students: rpcData.slice(0, limit), error: null };
    }

    const { data, error } = await supabase
      .from('registrations')
      .select('id, name, institution, campus_name, passport_photo, created_at')
      .eq('trip_type', 'inter_iit_2.0')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return { students: Array.isArray(data) ? data : [], error: null };
  } catch (error) {
    return { students: [], error: error?.message || 'Unable to fetch recent registrations' };
  }
};

/**
 * Optional Supabase RPC check/mark by hashed visitor IP so incognito/other browsers
 * on the same IP also avoid repeating the recent-registrations popup on refresh.
 */
export const checkCarnivalPopupIpSeen = async (ipHash) => {
  if (!ipHash) return false;
  try {
    const { data, error } = await supabase.rpc('check_carnival_popup_ip', {
      p_ip_hash: ipHash,
    });
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
};

export const markCarnivalPopupIpSeen = async (ipHash) => {
  if (!ipHash) return;
  try {
    await supabase.rpc('mark_carnival_popup_ip', { p_ip_hash: ipHash });
  } catch {
    // Non-critical if optional RPC table is not configured
  }
};

/**
 * Submit a Trip Registration
 */
export const submitRegistration = async (registrationData) => {
  try {
    const { error } = await supabase
      .from('registrations')
      .insert([registrationData]);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error submitting registration:', error);
    return { error: error.message };
  }
};

/**
 * Fetch All Registrations
 */
export const fetchAllRegistrations = async () => {
  try {
    const { data, error } = await supabase
      .from('registrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching registrations:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update a Registration
 */
export const updateRegistrationRecord = async (id, updatedData) => {
  try {
    const { data, error } = await supabase
      .from('registrations')
      .update(updatedData)
      .eq('id', id)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Registration not found or update not permitted');
    }
    return { data: data[0], error: null };
  } catch (error) {
    console.error('Error updating registration:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete a Registration
 */
export const deleteRegistrationRecord = async (id) => {
  try {
    const { error } = await supabase
      .from('registrations')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting registration:', error);
    return { error: error.message };
  }
};

/**
 * Fetch Carnival Memories (Photos & Videos/Reels)
 */
export const fetchCarnivalMemories = async () => {
  try {
    const { data, error } = await supabase
      .from('carnival_memories')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { memories: data, error: null };
  } catch {
    // Gracefully return empty so page falls back to curated memories if table isn't created yet
    return { memories: null, error: null };
  }
};

/**
 * Add Carnival Memory
 */
export const addCarnivalMemory = async (memoryData) => {
  try {
    const { data, error } = await supabase
      .from('carnival_memories')
      .insert([memoryData])
      .select();

    if (error) throw error;
    return { data: data?.[0] || null, error: null };
  } catch (error) {
    console.error('Error adding carnival memory:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Update Carnival Memory
 */
export const updateCarnivalMemory = async (id, updatedData) => {
  try {
    const { data, error } = await supabase
      .from('carnival_memories')
      .update(updatedData)
      .eq('id', id)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Memory not found or update not permitted');
    }
    return { data: data[0], error: null };
  } catch (error) {
    console.error('Error updating carnival memory:', error);
    return { data: null, error: error.message };
  }
};

/**
 * Delete Carnival Memory
 */
export const deleteCarnivalMemory = async (id) => {
  try {
    const { error } = await supabase
      .from('carnival_memories')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting carnival memory:', error);
    return { error: error.message };
  }
};
