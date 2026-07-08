import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { OverpassElement } from '../../../types';
import { Button } from '../../../shared/ui/Button';

interface BusinessDetailModalProps {
  element: OverpassElement | null;
  isOpen: boolean;
  onClose: () => void;
  isSaved: boolean;
  onSave: () => void;
  isSaving: boolean;
  savedLeadId: string | null;
  onSendEmail: (subject?: string, body?: string) => void;
  onGenerateDraft: () => void;
  emailDraft: { subject: string; body: string } | null;
  isGeneratingDraft: boolean;
  isSendingEmail: boolean;
  emailSent: boolean;
  onDiscoverEmail?: () => void;
  isDiscoveringEmail?: boolean;
  discoveredEmail?: string | null;
  discoveredSource?: string | null;
}

export const BusinessDetailModal = ({
  element,
  isOpen,
  onClose,
  isSaved,
  onSave,
  isSaving,
  savedLeadId,
  onSendEmail,
  onGenerateDraft,
  emailDraft,
  isGeneratingDraft,
  isSendingEmail,
  emailSent,
  onDiscoverEmail,
  isDiscoveringEmail,
  discoveredEmail,
  discoveredSource,
}: BusinessDetailModalProps) => {
  const [showCompose, setShowCompose] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Reset compose state when element changes
  useEffect(() => {
    setShowCompose(false);
    setComposeSubject('');
    setComposeBody('');
  }, [element?.id, element?.type]);

  // Update compose fields when draft is generated
  useEffect(() => {
    if (emailDraft) {
      setComposeSubject(emailDraft.subject);
      setComposeBody(emailDraft.body);
    }
  }, [emailDraft]);

  if (!element) return null;

  const tags = element.tags || {};
  const name = tags.name || tags['name:en'] || tags['name:ur'] || 'Unknown Business';
  const category = tags.amenity || tags.shop || tags.office || tags.tourism || tags.healthcare || 'Business';
  const subcategory = tags.cuisine || tags.brand || tags.operator || '';
  const address = [
    tags['addr:housenumber'],
    tags['addr:housename'],
    tags['addr:street'],
    tags['addr:place'],
    tags['addr:district'],
    tags['addr:city'],
    tags['addr:state'],
    tags['addr:postcode'],
    tags['addr:country'],
  ].filter(Boolean).join(', ');

  const phone = tags.phone || tags['contact:phone'] || tags['phone:mobile'] || '';
  const website = tags.website || tags['contact:website'] || '';
  const leadEmail = tags.email || tags['contact:email'] || '';
  const openingHours = tags.opening_hours || '';
  const wheelchair = tags.wheelchair || '';
  const indoor = tags.indoor || '';
  const smoking = tags.smoking || '';
  const takeaway = tags.takeaway || '';
  const delivery = tags.delivery || '';
  const outdoorSeating = tags.outdoor_seating || '';
  const internetAccess = tags.internet_access || tags['internet_access:wifi'] || '';
  const payment = [tags['payment:cash'], tags['payment:cards'], tags['payment:credit_cards']].filter(Boolean).join(', ');
  const description = tags.description || tags['description:en'] || '';
  const notes = tags.notes || '';

  const lat = element.lat || element.bounds?.minlat || 0;
  const lng = element.lon || element.bounds?.minlon || 0;

  const osmUrl = `https://www.openstreetmap.org/node/${element.id}`;
  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const osmEditUrl = `https://www.openstreetmap.org/edit?node=${element.id}`;

  const formatTagKey = (key: string) => {
    return key
      .replace(/:/g, ' ')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const allTags = Object.entries(tags).filter(([key, value]) => {
    if (!value || value === 'no' || value === 'false') return false;
    const skipKeys = ['name', 'name:en', 'name:ur', 'amenity', 'shop', 'office', 'tourism', 'healthcare',
      'addr:housenumber', 'addr:street', 'addr:city', 'addr:state', 'addr:postcode', 'addr:country',
      'phone', 'contact:phone', 'website', 'contact:website', 'email', 'contact:email',
      'opening_hours', 'cuisine', 'brand', 'operator', 'description', 'notes'];
    return !skipKeys.includes(key);
  });

  const handleSend = () => {
    onSendEmail(composeSubject, composeBody);
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-6 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12" />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wide">
                        {category}
                      </span>
                      {subcategory && (
                        <span className="text-xs text-primary-100">{subcategory}</span>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold leading-tight">{name}</h2>
                    {address && (
                      <p className="text-primary-100 mt-2 flex items-center gap-1.5">
                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="truncate">{address}</span>
                      </p>
                    )}
                  </div>
                  <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-colors flex-shrink-0">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {showCompose ? (
                /* Email Compose View */
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Email to {name}
                  </h3>

                  {!emailDraft && !isGeneratingDraft && !emailSent && (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-500 mb-4">Generate a personalized email draft using AI</p>
                      <Button onClick={onGenerateDraft} className="px-6">
                        Generate Email Draft
                      </Button>
                    </div>
                  )}

                  {isGeneratingDraft && (
                    <div className="text-center py-8">
                      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-sm text-gray-500">Generating personalized email...</p>
                    </div>
                  )}

                  {(emailDraft || composeBody) && !emailSent && (
                    <div className="space-y-4">
                      {leadEmail && (
                        <div className="text-sm text-gray-500 flex items-center gap-2">
                          <span className="font-medium">To:</span>
                          <span>{leadEmail}</span>
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                        <input
                          type="text"
                          value={composeSubject}
                          onChange={(e) => setComposeSubject(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                        <textarea
                          value={composeBody}
                          onChange={(e) => setComposeBody(e.target.value)}
                          rows={12}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                        />
                      </div>
                      <div className="flex gap-3">
                        <Button
                          onClick={handleSend}
                          disabled={isSendingEmail || !composeBody.trim()}
                          isLoading={isSendingEmail}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                          <span className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                            Send Email
                          </span>
                        </Button>
                        <Button variant="secondary" onClick={() => setShowCompose(false)} className="px-6">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {emailSent && (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-green-700 mb-1">Email Sent!</h3>
                      <p className="text-sm text-gray-500">Your email has been sent to {name}</p>
                      <Button variant="secondary" onClick={() => { setShowCompose(false); onClose(); }} className="mt-4">
                        Close
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                /* Business Detail View */
                <div className="space-y-5">
                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 mb-6">
                    {phone && (
                      <a href={`tel:${phone}`} className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                        Call
                      </a>
                    )}
                    {website && (
                      <a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
                        Website
                      </a>
                    )}
                    {leadEmail && (
                      <a href={`mailto:${leadEmail}`} className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors text-sm font-medium">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        Email
                      </a>
                    )}
                    {!leadEmail && isSaved && onDiscoverEmail && (
                      <button
                        onClick={onDiscoverEmail}
                        disabled={isDiscoveringEmail}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors text-sm font-medium disabled:opacity-50"
                      >
                        {isDiscoveringEmail ? (
                          <>
                            <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                            Searching...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            Find Email
                          </>
                        )}
                      </button>
                    )}
                    <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                      Google Maps
                    </a>
                    <a href={osmUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                      OpenStreetMap
                    </a>
                  </div>

                  {/* Contact Info */}
                  {(phone || leadEmail || website || discoveredEmail) && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Contact Information</h3>
                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        {phone && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Phone</p>
                              <a href={`tel:${phone}`} className="text-sm font-medium text-primary-600 hover:underline">{phone}</a>
                            </div>
                          </div>
                        )}
                        {(leadEmail || discoveredEmail) && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Email</p>
                              <span className="text-sm font-medium text-gray-900">{leadEmail || discoveredEmail}</span>
                              {discoveredSource && (
                                <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold ml-2">
                                  {discoveredSource === 'website' ? 'SCRAPED' : discoveredSource === 'pattern' ? 'PATTERN' : 'SEARCH'}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                        {website && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Website</p>
                              <a href={website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:underline truncate block max-w-[250px]">{website.replace(/https?:\/\//, '')}</a>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Operating Details */}
                  {(openingHours || wheelchair !== '' || smoking !== '' || indoor !== '') && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Operating Details</h3>
                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        {openingHours && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Opening Hours</p>
                              <p className="text-sm font-medium text-gray-900">{openingHours}</p>
                            </div>
                          </div>
                        )}
                        {wheelchair && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Wheelchair Access</p>
                              <p className="text-sm font-medium text-gray-900 capitalize">{wheelchair}</p>
                            </div>
                          </div>
                        )}
                        {smoking && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Smoking</p>
                              <p className="text-sm font-medium text-gray-900 capitalize">{smoking}</p>
                            </div>
                          </div>
                        )}
                        {indoor && (
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                              <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Indoor</p>
                              <p className="text-sm font-medium text-gray-900 capitalize">{indoor}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Services */}
                  {(takeaway !== '' || delivery !== '' || outdoorSeating !== '' || internetAccess) && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Services</h3>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="flex flex-wrap gap-2">
                          {takeaway && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-gray-700 border border-gray-200">
                              <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                              Takeaway: {takeaway}
                            </span>
                          )}
                          {delivery && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-gray-700 border border-gray-200">
                              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" /></svg>
                              Delivery: {delivery}
                            </span>
                          )}
                          {outdoorSeating && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-gray-700 border border-gray-200">
                              <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                              Outdoor Seating: {outdoorSeating}
                            </span>
                          )}
                          {internetAccess && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-gray-700 border border-gray-200">
                              <svg className="w-4 h-4 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.858 15.355-5.858 21.213 0" /></svg>
                              WiFi: {internetAccess}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Payment */}
                  {payment && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Payment Methods</h3>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-sm text-gray-700">{payment}</p>
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  {(description || notes) && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Description</h3>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{description || notes}</p>
                      </div>
                    </div>
                  )}

                  {/* Coordinates */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Location</h3>
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{lat.toFixed(6)}, {lng.toFixed(6)}</p>
                          <p className="text-xs text-gray-500 mt-0.5">OSM ID: {element.type}/{element.id}</p>
                        </div>
                        <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:underline">
                          View on Google Maps
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* All Other Tags */}
                  {allTags.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">All Tags ({allTags.length})</h3>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {allTags.map(([key, value]) => (
                            <div key={key} className="flex items-start gap-2">
                              <span className="text-xs font-medium text-gray-500 min-w-[100px]">{formatTagKey(key)}</span>
                              <span className="text-xs text-gray-900 break-all">{value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
              {showCompose && !emailSent ? (
                <a href={osmEditUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-500 hover:text-gray-700 hover:underline">
                  Edit on OpenStreetMap
                </a>
              ) : (
                <a href={osmEditUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-500 hover:text-gray-700 hover:underline">
                  Edit on OpenStreetMap
                </a>
              )}

              <div className="flex gap-2">
                {isSaved && savedLeadId && !showCompose && !emailSent && (
                  <Button
                    variant="secondary"
                    onClick={() => setShowCompose(true)}
                    className="px-4"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Send Email
                    </span>
                  </Button>
                )}
                <Button
                  variant={isSaved ? 'secondary' : 'primary'}
                  onClick={onSave}
                  disabled={isSaved || isSaving}
                  isLoading={isSaving}
                  className="px-6"
                >
                  {isSaved ? '✓ Saved as Lead' : 'Save as Lead'}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
