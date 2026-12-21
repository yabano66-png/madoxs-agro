import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderIcon } from '../icons.ts';
import { renderBadge } from '../components/badges.ts';
import type { FarmVerificationRecord } from '../../types/entities.ts';

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
];

export function renderFarmVerificationPage(
  record: FarmVerificationRecord | undefined,
  userContext: any,
  allRecords?: FarmVerificationRecord[]
): string {
  const isAdmin = userContext?.roles?.includes('MADOX_ADMIN') || userContext?.roles?.includes('FIELD_OFFICER');
  const status = record?.status || 'NOT_STARTED';
  const isSubmittedOrUnderReview = status === 'SUBMITTED' || status === 'UNDER_REVIEW';
  const isVerified = status === 'VERIFIED';
  const isRejected = status === 'REJECTED';

  const statusBadge =
    status === 'VERIFIED'
      ? `<span class="mx-badge mx-badge--success" style="font-size: 0.85rem; padding: 0.35rem 0.85rem; background: #D1FAE5; color: #065F46; border: 1px solid #A7F3D0; font-weight: 700; border-radius: 20px;">✓ VERIFIED FARM</span>`
      : status === 'UNDER_REVIEW'
      ? `<span class="mx-badge mx-badge--warning" style="font-size: 0.85rem; padding: 0.35rem 0.85rem; background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; font-weight: 700; border-radius: 20px;">⏳ UNDER REVIEW</span>`
      : status === 'SUBMITTED'
      ? `<span class="mx-badge mx-badge--info" style="font-size: 0.85rem; padding: 0.35rem 0.85rem; background: #EFF6FF; color: #1E40AF; border: 1px solid #BFDBFE; font-weight: 700; border-radius: 20px;">📋 SUBMITTED</span>`
      : status === 'REJECTED'
      ? `<span class="mx-badge mx-badge--danger" style="font-size: 0.85rem; padding: 0.35rem 0.85rem; background: #FEE2E2; color: #991B1B; border: 1px solid #FECACA; font-weight: 700; border-radius: 20px;">✕ ACTION REQUIRED / REJECTED</span>`
      : `<span class="mx-badge mx-badge--neutral" style="font-size: 0.85rem; padding: 0.35rem 0.85rem; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; font-weight: 700; border-radius: 20px;">NOT STARTED</span>`;

  const stateOptions = NIGERIAN_STATES.map(s => {
    const isSelected = (record?.state || userContext?.state || 'FCT') === s ? 'selected' : '';
    return `<option value="${s}" ${isSelected}>${s}</option>`;
  }).join('\n');

  const content = `
    <div style="max-width: 1000px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.75rem;">
      <!-- Page Header -->
      <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 0.35rem;">
            <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(21, 150, 106, 0.12); color: #15966A; display: flex; align-items: center; justify-content: center;">
              ${renderIcon('shield-check', { size: 22 })}
            </div>
            <h1 style="font-size: 1.6rem; font-weight: 800; color: #123C32; margin: 0;">Farm Verification</h1>
          </div>
          <p style="color: #64748B; font-size: 0.9rem; margin: 0; max-width: 600px;">
            Verify your physical farm location, agricultural commodities, and identity to unlock certified farmer status, bulk off-taker contracts, and agricultural financing.
          </p>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.35rem;">
          <span style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: #64748B;">Current Status</span>
          ${statusBadge}
        </div>
      </div>

      <!-- Reviewer Feedback Banner (If Rejected or Under Review) -->
      ${isRejected ? `
        <div style="background: #FEF2F2; border: 1.5px solid #F87171; border-radius: 10px; padding: 1.25rem 1.5rem; display: flex; gap: 1rem; align-items: flex-start;">
          <div style="color: #DC2626; flex-shrink: 0; margin-top: 2px;">
            ${renderIcon('alert-triangle', { size: 24 })}
          </div>
          <div>
            <h4 style="margin: 0 0 0.35rem 0; color: #991B1B; font-size: 1rem; font-weight: 700;">Verification Requires Revision</h4>
            <p style="margin: 0 0 0.5rem 0; color: #7F1D1D; font-size: 0.875rem; line-height: 1.5;">
              <strong>Inspector Feedback:</strong> ${escapeHtml(record?.reviewerFeedback || 'Please update the farm details and recapture farm photographs or GPS coordinates to complete verification.')}
            </p>
            <button type="button" onclick="enableEditMode()" class="mx-btn mx-btn-sm" style="background: #DC2626; color: #ffffff; border: none; font-weight: 600; padding: 0.4rem 0.85rem; border-radius: 6px; cursor: pointer;">
              Update & Resubmit Farm Verification
            </button>
          </div>
        </div>
      ` : ''}

      ${isVerified ? `
        <div style="background: #ECFDF5; border: 1.5px solid #34D399; border-radius: 10px; padding: 1.25rem 1.5rem; display: flex; gap: 1rem; align-items: center;">
          <div style="color: #059669; flex-shrink: 0;">
            ${renderIcon('shield-check', { size: 28 })}
          </div>
          <div>
            <h4 style="margin: 0 0 0.25rem 0; color: #065F46; font-size: 1rem; font-weight: 700;">Farm Verification Complete & Certified</h4>
            <p style="margin: 0; color: #047857; font-size: 0.875rem;">
              Your farm has been authenticated and verified on the Madox Agricultural Registry. Verification Reference: <strong>${escapeHtml(record?.verificationId || '')}</strong>.
              ${record?.reviewedAt ? ` Verified on ${new Date(record.reviewedAt).toLocaleDateString()}.` : ''}
            </p>
          </div>
        </div>
      ` : ''}

      ${isSubmittedOrUnderReview ? `
        <div style="background: #EFF6FF; border: 1.5px solid #60A5FA; border-radius: 10px; padding: 1.25rem 1.5rem; display: flex; gap: 1rem; align-items: flex-start;">
          <div style="color: #2563EB; flex-shrink: 0; margin-top: 2px;">
            ${renderIcon('info', { size: 24 })}
          </div>
          <div style="flex: 1;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
              <h4 style="margin: 0; color: #1E40AF; font-size: 1rem; font-weight: 700;">Farm Verification Dossier Submitted</h4>
              <span style="font-size: 0.8rem; color: #3B82F6; font-weight: 600;">Reference: ${escapeHtml(record?.verificationId || '')}</span>
            </div>
            <p style="margin: 0.35rem 0 0 0; color: #1D4ED8; font-size: 0.875rem; line-height: 1.5;">
              Your submission was received on ${record?.submittedAt ? new Date(record.submittedAt).toLocaleDateString() : 'recently'}. A certified Madox Agricultural Field Officer is reviewing your farm coordinates, identity photograph, and land plot boundaries. Farmers cannot self-verify. You will receive an SMS and dashboard notification once verification is finalized.
            </p>
          </div>
        </div>
      ` : ''}

      <!-- Admin Review Panel (Visible to Admins / Field Officers) -->
      ${isAdmin && allRecords && allRecords.length > 0 ? `
        <div style="background: #ffffff; border: 1px solid #CBD5E1; border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #123C32; display: flex; align-items: center; gap: 0.5rem;">
              ${renderIcon('users', { size: 20 })}
              Field Officer Verification Queue (${allRecords.length})
            </h3>
          </div>
          <div style="overflow-x: auto;">
            <table class="mx-table" style="width: 100%; border-collapse: collapse; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid #E2E8F0; text-align: left; background: #F8FAFC;">
                  <th style="padding: 0.75rem 1rem;">Verification ID</th>
                  <th style="padding: 0.75rem 1rem;">Farm Name</th>
                  <th style="padding: 0.75rem 1rem;">State / LGA</th>
                  <th style="padding: 0.75rem 1rem;">Size</th>
                  <th style="padding: 0.75rem 1rem;">GPS Lat/Lng</th>
                  <th style="padding: 0.75rem 1rem;">Status</th>
                  <th style="padding: 0.75rem 1rem; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${allRecords.map(r => `
                  <tr style="border-bottom: 1px solid #E2E8F0;">
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(r.verificationId)}</td>
                    <td style="padding: 0.75rem 1rem;">${escapeHtml(r.farmName)}</td>
                    <td style="padding: 0.75rem 1rem;">${escapeHtml(r.state)} / ${escapeHtml(r.lga)}</td>
                    <td style="padding: 0.75rem 1rem;">${r.farmSize} ${escapeHtml(r.sizeUnit)}</td>
                    <td style="padding: 0.75rem 1rem; font-size: 0.8rem; font-family: monospace;">
                      ${r.gpsLocation ? `${r.gpsLocation.latitude.toFixed(4)}, ${r.gpsLocation.longitude.toFixed(4)}` : 'Not recorded'}
                    </td>
                    <td style="padding: 0.75rem 1rem;">
                      <span class="mx-badge ${r.status === 'VERIFIED' ? 'mx-badge--success' : r.status === 'REJECTED' ? 'mx-badge--danger' : 'mx-badge--warning'}">
                        ${r.status}
                      </span>
                    </td>
                    <td style="padding: 0.75rem 1rem; text-align: right;">
                      <button type="button" onclick="openAdminReviewModal('${r.verificationId}', '${escapeHtml(r.farmName)}', '${r.status}')" class="mx-btn mx-btn-sm mx-btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.8rem;">
                        Audit
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <!-- Main Form / Read-Only View Container -->
      <form id="farmVerificationForm" onsubmit="submitFarmVerification(event)" style="display: flex; flex-direction: column; gap: 1.5rem;">
        
        <!-- SECTION A: FARM INFORMATION -->
        <div style="background: #ffffff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.25rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.85rem;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: #15966A; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">
              A
            </div>
            <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #123C32;">Farm Information</h3>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem;">
            <div class="mx-form-group">
              <label class="mx-label" for="farmName"><span>Farm / Enterprise Name<span class="mx-required-mark">*</span></span></label>
              <input type="text" id="farmName" class="mx-input" placeholder="e.g. Green Acres Farm Benue" value="${escapeHtml(record?.farmName || '')}" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
            </div>

            <div class="mx-form-group">
              <label class="mx-label" for="farmType"><span>Farm Operation Type<span class="mx-required-mark">*</span></span></label>
              <select id="farmType" class="mx-select" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
                <option value="Crop Farming" ${record?.farmType === 'Crop Farming' ? 'selected' : ''}>Crop Farming (Grains, Tubers, Legumes)</option>
                <option value="Livestock Farming" ${record?.farmType === 'Livestock Farming' ? 'selected' : ''}>Livestock Farming (Cattle, Goats, Sheep)</option>
                <option value="Mixed Farming" ${record?.farmType === 'Mixed Farming' ? 'selected' : ''}>Mixed Farming (Crops & Animals)</option>
                <option value="Poultry Farming" ${record?.farmType === 'Poultry Farming' ? 'selected' : ''}>Poultry (Broilers, Layers)</option>
                <option value="Aquaculture / Fish" ${record?.farmType === 'Aquaculture / Fish' ? 'selected' : ''}>Aquaculture / Fish Farming</option>
                <option value="Agro-Forestry / Tree Crops" ${record?.farmType === 'Agro-Forestry / Tree Crops' ? 'selected' : ''}>Agro-Forestry (Cocoa, Oil Palm, Cashew)</option>
                <option value="Horticulture / Vegetables" ${record?.farmType === 'Horticulture / Vegetables' ? 'selected' : ''}>Horticulture & Greenhouse Vegetables</option>
                <option value="Other" ${record?.farmType === 'Other' ? 'selected' : ''}>Other Agricultural Production</option>
              </select>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 1.25rem; margin-top: 1.25rem;">
            <div class="mx-form-group">
              <label class="mx-label" for="farmAddress"><span>Farm Address / Village / Community<span class="mx-required-mark">*</span></span></label>
              <input type="text" id="farmAddress" class="mx-input" placeholder="e.g. Km 12 Makurdi-Aliade Road, Apir Village" value="${escapeHtml(record?.farmAddress || '')}" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
            </div>

            <div class="mx-form-group">
              <label class="mx-label" for="farmState"><span>State<span class="mx-required-mark">*</span></span></label>
              <select id="farmState" class="mx-select" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
                ${stateOptions}
              </select>
            </div>

            <div class="mx-form-group">
              <label class="mx-label" for="farmLga"><span>LGA (Local Govt)<span class="mx-required-mark">*</span></span></label>
              <input type="text" id="farmLga" class="mx-input" placeholder="e.g. Guma" value="${escapeHtml(record?.lga || '')}" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 1.25rem; margin-top: 1.25rem;">
            <div class="mx-form-group">
              <label class="mx-label" for="farmSize"><span>Total Land Size<span class="mx-required-mark">*</span></span></label>
              <input type="number" step="0.1" min="0.1" id="farmSize" class="mx-input" placeholder="e.g. 5" value="${record?.farmSize || ''}" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
            </div>

            <div class="mx-form-group">
              <label class="mx-label" for="sizeUnit"><span>Unit of Measure<span class="mx-required-mark">*</span></span></label>
              <select id="sizeUnit" class="mx-select" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
                <option value="HECTARES" ${record?.sizeUnit === 'HECTARES' ? 'selected' : ''}>Hectares</option>
                <option value="ACRES" ${record?.sizeUnit === 'ACRES' ? 'selected' : ''}>Acres</option>
                <option value="PLOTS" ${record?.sizeUnit === 'PLOTS' ? 'selected' : ''}>Plots</option>
              </select>
            </div>

            <div class="mx-form-group">
              <label class="mx-label" for="cropsOrLivestock"><span>Primary Commodities Produced<span class="mx-required-mark">*</span></span></label>
              <input type="text" id="cropsOrLivestock" class="mx-input" placeholder="e.g. Yellow Maize, Soybeans, Cassava" value="${escapeHtml(record?.cropsOrLivestock || '')}" ${isSubmittedOrUnderReview || isVerified ? 'disabled' : 'required'}>
            </div>
          </div>
        </div>

        <!-- SECTION B & C: PHOTOGRAPHS (FARMER & FARM) -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem;">
          
          <!-- SECTION B: FARMER PHOTOGRAPH -->
          <div style="background: #ffffff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column;">
            <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.85rem;">
              <div style="width: 28px; height: 28px; border-radius: 50%; background: #15966A; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">
                B
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #123C32;">Farmer Face Photograph</h3>
                <span style="font-size: 0.775rem; color: #64748B;">Clear passport-style or mobile selfie photo</span>
              </div>
            </div>

            <!-- Preview Box -->
            <div id="farmerPhotoBox" style="flex: 1; min-height: 190px; border: 2px dashed #CBD5E1; border-radius: 10px; background: #F8FAFC; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; position: relative; margin-bottom: 1rem;">
              ${record?.farmerPhotoUrl ? `
                <img id="farmerPhotoImg" src="${escapeHtml(record.farmerPhotoUrl)}" alt="Farmer Photograph" style="width: 100%; height: 100%; object-fit: cover; max-height: 220px;">
              ` : `
                <div id="farmerPhotoPlaceholder" style="text-align: center; padding: 1.5rem; color: #94A3B8;">
                  <div style="display: inline-flex; width: 48px; height: 48px; border-radius: 50%; background: #E2E8F0; align-items: center; justify-content: center; margin-bottom: 0.5rem; color: #64748B;">
                    ${renderIcon('user', { size: 26 })}
                  </div>
                  <div style="font-weight: 600; color: #475569; font-size: 0.875rem;">No photograph uploaded</div>
                  <div style="font-size: 0.75rem;">JPG, PNG, or WebP up to 5MB</div>
                </div>
                <img id="farmerPhotoImg" src="" alt="Farmer Photograph" style="display: none; width: 100%; height: 100%; object-fit: cover; max-height: 220px;">
              `}
            </div>

            <input type="hidden" id="farmerPhotoData" value="${escapeHtml(record?.farmerPhotoUrl || '')}">

            ${!isSubmittedOrUnderReview && !isVerified ? `
              <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                <label class="mx-btn mx-btn-secondary mx-btn-sm" style="flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; cursor: pointer; padding: 0.55rem 0.75rem; font-size: 0.825rem;">
                  ${renderIcon('camera', { size: 16 })}
                  <span>Take Selfie</span>
                  <input type="file" id="farmerCameraInput" accept="image/*" capture="user" style="display: none;" onchange="handleImageFile(event, 'farmerPhotoData', 'farmerPhotoImg', 'farmerPhotoPlaceholder')">
                </label>
                <label class="mx-btn mx-btn-ghost mx-btn-sm" style="border: 1px solid #CBD5E1; flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; cursor: pointer; padding: 0.55rem 0.75rem; font-size: 0.825rem;">
                  ${renderIcon('upload', { size: 16 })}
                  <span>Browse File</span>
                  <input type="file" id="farmerFileInput" accept="image/png,image/jpeg,image/webp" style="display: none;" onchange="handleImageFile(event, 'farmerPhotoData', 'farmerPhotoImg', 'farmerPhotoPlaceholder')">
                </label>
              </div>
            ` : ''}
          </div>

          <!-- SECTION C: FARM PHOTOGRAPH -->
          <div style="background: #ffffff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column;">
            <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.85rem;">
              <div style="width: 28px; height: 28px; border-radius: 50%; background: #15966A; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">
                C
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #123C32;">Farm Field / Plot Photo</h3>
                <span style="font-size: 0.775rem; color: #64748B;">Wide photo of crops, field boundary, or farm entrance</span>
              </div>
            </div>

            <!-- Preview Box -->
            <div id="farmPhotoBox" style="flex: 1; min-height: 190px; border: 2px dashed #CBD5E1; border-radius: 10px; background: #F8FAFC; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; position: relative; margin-bottom: 1rem;">
              ${record?.farmPhotoUrl ? `
                <img id="farmPhotoImg" src="${escapeHtml(record.farmPhotoUrl)}" alt="Farm Photograph" style="width: 100%; height: 100%; object-fit: cover; max-height: 220px;">
              ` : `
                <div id="farmPhotoPlaceholder" style="text-align: center; padding: 1.5rem; color: #94A3B8;">
                  <div style="display: inline-flex; width: 48px; height: 48px; border-radius: 50%; background: #E2E8F0; align-items: center; justify-content: center; margin-bottom: 0.5rem; color: #64748B;">
                    ${renderIcon('globe', { size: 26 })}
                  </div>
                  <div style="font-weight: 600; color: #475569; font-size: 0.875rem;">No photograph uploaded</div>
                  <div style="font-size: 0.75rem;">JPG, PNG, or WebP up to 5MB</div>
                </div>
                <img id="farmPhotoImg" src="" alt="Farm Photograph" style="display: none; width: 100%; height: 100%; object-fit: cover; max-height: 220px;">
              `}
            </div>

            <input type="hidden" id="farmPhotoData" value="${escapeHtml(record?.farmPhotoUrl || '')}">

            ${!isSubmittedOrUnderReview && !isVerified ? `
              <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                <label class="mx-btn mx-btn-secondary mx-btn-sm" style="flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; cursor: pointer; padding: 0.55rem 0.75rem; font-size: 0.825rem;">
                  ${renderIcon('camera', { size: 16 })}
                  <span>Rear Camera</span>
                  <input type="file" id="farmCameraInput" accept="image/*" capture="environment" style="display: none;" onchange="handleImageFile(event, 'farmPhotoData', 'farmPhotoImg', 'farmPhotoPlaceholder')">
                </label>
                <label class="mx-btn mx-btn-ghost mx-btn-sm" style="border: 1px solid #CBD5E1; flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; cursor: pointer; padding: 0.55rem 0.75rem; font-size: 0.825rem;">
                  ${renderIcon('upload', { size: 16 })}
                  <span>Browse File</span>
                  <input type="file" id="farmFileInput" accept="image/png,image/jpeg,image/webp" style="display: none;" onchange="handleImageFile(event, 'farmPhotoData', 'farmPhotoImg', 'farmPhotoPlaceholder')">
                </label>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- SECTION D: CURRENT GPS LOCATION -->
        <div style="background: #ffffff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.85rem;">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <div style="width: 28px; height: 28px; border-radius: 50%; background: #15966A; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">
                D
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #123C32;">Farm Geolocation Coordinates</h3>
                <span style="font-size: 0.775rem; color: #64748B;">Physical on-site GPS verification via device sensor</span>
              </div>
            </div>

            ${!isSubmittedOrUnderReview && !isVerified ? `
              <button type="button" id="btnCaptureGps" onclick="captureCurrentLocation()" class="mx-btn mx-btn-primary mx-btn-sm" style="display: flex; align-items: center; gap: 0.5rem; background: #123C32;">
                ${renderIcon('map-pin', { size: 16 })}
                <span id="captureGpsText">Capture Current Farm Location</span>
                <span id="captureGpsSpinner" style="display: none;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" style="animation: spin 0.8s linear infinite;">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                </span>
              </button>
            ` : ''}
          </div>

          <!-- GPS Consent Disclosure -->
          <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 0.85rem 1.15rem; margin-bottom: 1.25rem; font-size: 0.825rem; color: #475569; display: flex; gap: 0.75rem; align-items: center;">
            <div style="color: #15966A; flex-shrink: 0;">
              ${renderIcon('info', { size: 20 })}
            </div>
            <div>
              <strong>Location Data Consent:</strong> By clicking "Capture Current Farm Location", you authorize Madox to query your device's GPS hardware. The latitude, longitude, and accuracy radius are cryptographically pinned to your farm registry record to verify physical farming activities.
            </div>
          </div>

          <!-- GPS Display Box -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
            <div style="padding: 1rem; border-radius: 8px; background: #FAF7F2; border: 1px solid #E8E0D5;">
              <span style="font-size: 0.75rem; color: #64748B; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.25rem;">Latitude</span>
              <span id="gpsLatDisplay" style="font-size: 1.15rem; font-weight: 800; color: #123C32; font-family: monospace;">
                ${record?.gpsLocation?.latitude !== undefined ? record.gpsLocation.latitude.toFixed(6) : 'Not captured'}
              </span>
            </div>

            <div style="padding: 1rem; border-radius: 8px; background: #FAF7F2; border: 1px solid #E8E0D5;">
              <span style="font-size: 0.75rem; color: #64748B; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.25rem;">Longitude</span>
              <span id="gpsLngDisplay" style="font-size: 1.15rem; font-weight: 800; color: #123C32; font-family: monospace;">
                ${record?.gpsLocation?.longitude !== undefined ? record.gpsLocation.longitude.toFixed(6) : 'Not captured'}
              </span>
            </div>

            <div style="padding: 1rem; border-radius: 8px; background: #FAF7F2; border: 1px solid #E8E0D5;">
              <span style="font-size: 0.75rem; color: #64748B; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.25rem;">Sensor Accuracy</span>
              <span id="gpsAccDisplay" style="font-size: 1.15rem; font-weight: 800; color: #123C32;">
                ${record?.gpsLocation?.accuracyMeters !== undefined ? `±${Math.round(record.gpsLocation.accuracyMeters)} meters` : '—'}
              </span>
            </div>

            <div style="padding: 1rem; border-radius: 8px; background: #FAF7F2; border: 1px solid #E8E0D5;">
              <span style="font-size: 0.75rem; color: #64748B; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.25rem;">Captured At</span>
              <span id="gpsTimeDisplay" style="font-size: 0.85rem; font-weight: 600; color: #123C32;">
                ${record?.gpsLocation?.capturedAt ? new Date(record.gpsLocation.capturedAt).toLocaleString() : 'Pending'}
              </span>
            </div>
          </div>

          <div id="gpsAlertBox" style="display: none; margin-top: 1rem; padding: 0.75rem 1rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <!-- Hidden GPS Inputs -->
          <input type="hidden" id="gpsLatitude" value="${record?.gpsLocation?.latitude || ''}">
          <input type="hidden" id="gpsLongitude" value="${record?.gpsLocation?.longitude || ''}">
          <input type="hidden" id="gpsAccuracy" value="${record?.gpsLocation?.accuracyMeters || ''}">
          <input type="hidden" id="gpsTimestamp" value="${record?.gpsLocation?.capturedAt || ''}">
        </div>

        <!-- Submission Actions & Error Notifications -->
        <div id="formErrorBox" style="display: none; background: #FEE2E2; border: 1px solid #FCA5A5; color: #991B1B; padding: 0.85rem 1.25rem; border-radius: 8px; font-size: 0.875rem;"></div>
        <div id="formSuccessBox" style="display: none; background: #D1FAE5; border: 1px solid #6EE7B7; color: #065F46; padding: 0.85rem 1.25rem; border-radius: 8px; font-size: 0.875rem;"></div>

        ${!isSubmittedOrUnderReview && !isVerified ? `
          <div style="display: flex; justify-content: flex-end; gap: 1rem; align-items: center; margin-top: 0.5rem;">
            <button type="button" onclick="openReviewModal()" class="mx-btn mx-btn-primary mx-btn-lg" style="background: #15966A; min-width: 240px; font-weight: 700;">
              Review & Submit Verification &rarr;
            </button>
          </div>
        ` : ''}
      </form>
    </div>

    <!-- SECTION E: REVIEW SUMMARY MODAL -->
    <div id="reviewSummaryModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 9999; align-items: center; justify-content: center; padding: 1.5rem;">
      <div style="background: #ffffff; width: 100%; max-width: 600px; border-radius: 14px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3); overflow: hidden; display: flex; flex-direction: column; max-height: 90vh;">
        <div style="padding: 1.25rem 1.5rem; background: #123C32; color: #ffffff; display: flex; justify-content: space-between; align-items: center;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700; display: flex; align-items: center; gap: 0.5rem;">
            ${renderIcon('shield-check', { size: 22 })}
            Confirm Farm Verification Details
          </h3>
          <button type="button" onclick="closeReviewModal()" style="background: none; border: none; color: #CBD5E1; font-size: 1.5rem; cursor: pointer; line-height: 1;">&times;</button>
        </div>

        <div style="padding: 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1.25rem;">
          <p style="margin: 0; font-size: 0.875rem; color: #64748B;">
            Please carefully confirm your submitted farm data. Once submitted, your farm verification application is transferred to the Madox verification pipeline.
          </p>

          <div style="background: #FAF7F2; border: 1px solid #E8E0D5; border-radius: 10px; padding: 1.15rem; font-size: 0.875rem; display: flex; flex-direction: column; gap: 0.65rem;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">Farm Name:</span>
              <strong id="revFarmName" style="color: #123C32;">—</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">Operation Type:</span>
              <strong id="revFarmType" style="color: #123C32;">—</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">Location / Address:</span>
              <strong id="revFarmLocation" style="color: #123C32;">—</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">Farm Size:</span>
              <strong id="revFarmSize" style="color: #123C32;">—</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">Commodities:</span>
              <strong id="revCommodities" style="color: #123C32;">—</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748B;">GPS Coordinates:</span>
              <strong id="revGps" style="color: #123C32; font-family: monospace;">—</strong>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div style="border: 1px solid #E2E8F0; border-radius: 8px; padding: 0.75rem; text-align: center;">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748B; margin-bottom: 0.35rem;">Farmer Photograph</div>
              <div id="revFarmerPhotoStatus" style="font-size: 0.85rem; font-weight: 600;">—</div>
            </div>
            <div style="border: 1px solid #E2E8F0; border-radius: 8px; padding: 0.75rem; text-align: center;">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748B; margin-bottom: 0.35rem;">Farm Field Photo</div>
              <div id="revFarmPhotoStatus" style="font-size: 0.85rem; font-weight: 600;">—</div>
            </div>
          </div>
        </div>

        <div style="padding: 1.15rem 1.5rem; background: #F8FAFC; border-top: 1px solid #E2E8F0; display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button type="button" onclick="closeReviewModal()" class="mx-btn mx-btn-ghost">Back to Edit</button>
          <button type="button" id="btnConfirmSubmit" onclick="submitFarmVerification()" class="mx-btn mx-btn-primary" style="background: #15966A;">
            <span id="submitBtnText">Confirm & Submit Application</span>
            <span id="submitBtnSpinner" style="display: none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" style="animation: spin 0.8s linear infinite;">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Admin Audit Review Modal -->
    <div id="adminReviewModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 9999; align-items: center; justify-content: center; padding: 1.5rem;">
      <div style="background: #ffffff; width: 100%; max-width: 520px; border-radius: 14px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3); overflow: hidden;">
        <div style="padding: 1.25rem 1.5rem; background: #123C32; color: #ffffff; display: flex; justify-content: space-between; align-items: center;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Audit Farm Verification</h3>
          <button type="button" onclick="closeAdminReviewModal()" style="background: none; border: none; color: #CBD5E1; font-size: 1.5rem; cursor: pointer;">&times;</button>
        </div>
        <div style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;">
          <input type="hidden" id="adminAuditVerifId" value="">
          <div>
            <span style="font-size: 0.8rem; color: #64748B;">Farm:</span>
            <div id="adminAuditFarmName" style="font-weight: 700; font-size: 1rem; color: #123C32;"></div>
          </div>
          <div class="mx-form-group">
            <label class="mx-label" for="adminAuditDecision"><span>Decision<span class="mx-required-mark">*</span></span></label>
            <select id="adminAuditDecision" class="mx-select">
              <option value="VERIFIED">Approve & Mark Verified (VERIFIED)</option>
              <option value="UNDER_REVIEW">Move to Inspection (UNDER_REVIEW)</option>
              <option value="REJECTED">Reject / Request Corrections (REJECTED)</option>
            </select>
          </div>
          <div class="mx-form-group">
            <label class="mx-label" for="adminAuditFeedback"><span>Reviewer Feedback / Officer Notes</span></label>
            <textarea id="adminAuditFeedback" class="mx-input" rows="3" placeholder="Enter reason or instructions for the farmer..."></textarea>
          </div>
        </div>
        <div style="padding: 1rem 1.5rem; background: #F8FAFC; border-top: 1px solid #E2E8F0; display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button type="button" onclick="closeAdminReviewModal()" class="mx-btn mx-btn-ghost">Cancel</button>
          <button type="button" onclick="submitAdminDecision()" class="mx-btn mx-btn-primary">Save Decision</button>
        </div>
      </div>
    </div>

    <!-- Client-Side JavaScript Logic -->
    <script>
      function handleImageFile(event, hiddenFieldId, imgElementId, placeholderId) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
          alert('Photo size exceeds 5MB limit. Please upload a smaller image.');
          return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
          const base64 = e.target.result;
          document.getElementById(hiddenFieldId).value = base64;
          const img = document.getElementById(imgElementId);
          if (img) {
            img.src = base64;
            img.style.display = 'block';
          }
          const ph = document.getElementById(placeholderId);
          if (ph) ph.style.display = 'none';
        };
        reader.readAsDataURL(file);
      }

      function captureCurrentLocation() {
        const alertBox = document.getElementById('gpsAlertBox');
        alertBox.style.display = 'none';

        if (!navigator.geolocation) {
          alertBox.style.display = 'block';
          alertBox.style.background = '#FEE2E2';
          alertBox.style.color = '#991B1B';
          alertBox.innerText = 'Geolocation is not supported by your browser or device.';
          return;
        }

        const btnText = document.getElementById('captureGpsText');
        const spinner = document.getElementById('captureGpsSpinner');
        btnText.style.display = 'none';
        spinner.style.display = 'inline-flex';

        navigator.geolocation.getCurrentPosition(
          function(pos) {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            const acc = pos.coords.accuracy;
            const now = new Date().toISOString();

            document.getElementById('gpsLatitude').value = lat;
            document.getElementById('gpsLongitude').value = lng;
            document.getElementById('gpsAccuracy').value = acc;
            document.getElementById('gpsTimestamp').value = now;

            document.getElementById('gpsLatDisplay').innerText = lat.toFixed(6) + '°';
            document.getElementById('gpsLngDisplay').innerText = lng.toFixed(6) + '°';
            document.getElementById('gpsAccDisplay').innerText = '±' + Math.round(acc) + ' meters';
            document.getElementById('gpsTimeDisplay').innerText = new Date(now).toLocaleTimeString();

            btnText.style.display = 'inline';
            spinner.style.display = 'none';

            alertBox.style.display = 'block';
            alertBox.style.background = '#D1FAE5';
            alertBox.style.color = '#065F46';
            alertBox.innerHTML = '✓ Farm coordinates captured successfully with ±' + Math.round(acc) + 'm accuracy.';
          },
          function(err) {
            btnText.style.display = 'inline';
            spinner.style.display = 'none';
            alertBox.style.display = 'block';
            alertBox.style.background = '#FEE2E2';
            alertBox.style.color = '#991B1B';

            let msg = 'Failed to capture GPS coordinates.';
            if (err.code === 1) msg = 'Location permission denied. Please allow location access in your browser settings to verify farm coordinates.';
            else if (err.code === 2) msg = 'Location unavailable. Ensure GPS hardware is enabled.';
            else if (err.code === 3) msg = 'Location request timed out. Please try again.';
            alertBox.innerText = msg;
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
      }

      function openReviewModal() {
        const farmName = document.getElementById('farmName').value.trim();
        const farmType = document.getElementById('farmType').value;
        const farmAddress = document.getElementById('farmAddress').value.trim();
        const state = document.getElementById('farmState').value;
        const lga = document.getElementById('farmLga').value.trim();
        const farmSize = document.getElementById('farmSize').value.trim();
        const sizeUnit = document.getElementById('sizeUnit').value;
        const crops = document.getElementById('cropsOrLivestock').value.trim();
        const lat = document.getElementById('gpsLatitude').value;
        const lng = document.getElementById('gpsLongitude').value;
        const farmerPhoto = document.getElementById('farmerPhotoData').value;
        const farmPhoto = document.getElementById('farmPhotoData').value;

        const errBox = document.getElementById('formErrorBox');
        errBox.style.display = 'none';

        if (!farmName || !farmAddress || !lga || !farmSize || !crops) {
          errBox.innerText = 'Please complete all required fields in Section A before proceeding.';
          errBox.style.display = 'block';
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        document.getElementById('revFarmName').innerText = farmName;
        document.getElementById('revFarmType').innerText = farmType;
        document.getElementById('revFarmLocation').innerText = farmAddress + ', ' + lga + ', ' + state;
        document.getElementById('revFarmSize').innerText = farmSize + ' ' + sizeUnit;
        document.getElementById('revCommodities').innerText = crops;
        document.getElementById('revGps').innerText = lat && lng ? (parseFloat(lat).toFixed(4) + ', ' + parseFloat(lng).toFixed(4)) : 'Not captured (Recommended)';

        document.getElementById('revFarmerPhotoStatus').innerHTML = farmerPhoto ? '<span style="color: #059669;">✓ Photo Attached</span>' : '<span style="color: #D97706;">⚠️ Pending</span>';
        document.getElementById('revFarmPhotoStatus').innerHTML = farmPhoto ? '<span style="color: #059669;">✓ Photo Attached</span>' : '<span style="color: #D97706;">⚠️ Pending</span>';

        document.getElementById('reviewSummaryModal').style.display = 'flex';
      }

      function closeReviewModal() {
        document.getElementById('reviewSummaryModal').style.display = 'none';
      }

      function enableEditMode() {
        const inputs = document.querySelectorAll('#farmVerificationForm input, #farmVerificationForm select');
        inputs.forEach(el => el.disabled = false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      async function submitFarmVerification(e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const btnText = document.getElementById('submitBtnText');
        const spinner = document.getElementById('submitBtnSpinner');
        const btn = document.getElementById('btnConfirmSubmit');
        btn.disabled = true;
        btnText.style.display = 'none';
        spinner.style.display = 'inline-flex';

        const latVal = document.getElementById('gpsLatitude').value;
        const lngVal = document.getElementById('gpsLongitude').value;
        const accVal = document.getElementById('gpsAccuracy').value;
        const timeVal = document.getElementById('gpsTimestamp').value;

        const payload = {
          farmName: document.getElementById('farmName').value.trim(),
          farmType: document.getElementById('farmType').value,
          farmAddress: document.getElementById('farmAddress').value.trim(),
          state: document.getElementById('farmState').value,
          lga: document.getElementById('farmLga').value.trim(),
          farmSize: parseFloat(document.getElementById('farmSize').value.trim()),
          sizeUnit: document.getElementById('sizeUnit').value,
          cropsOrLivestock: document.getElementById('cropsOrLivestock').value.trim(),
          farmerPhotoUrl: document.getElementById('farmerPhotoData').value || undefined,
          farmPhotoUrl: document.getElementById('farmPhotoData').value || undefined,
          gpsLocation: latVal && lngVal ? {
            latitude: parseFloat(latVal),
            longitude: parseFloat(lngVal),
            accuracyMeters: accVal ? parseFloat(accVal) : undefined,
            capturedAt: timeVal || new Date().toISOString()
          } : undefined
        };

        const token = localStorage.getItem('matip_token');

        try {
          const res = await fetch('/api/v1/farmer/verification', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify(payload),
            credentials: 'same-origin'
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Failed to submit farm verification');
          }

          closeReviewModal();
          const succBox = document.getElementById('formSuccessBox');
          succBox.innerText = '✓ Farm verification dossier submitted successfully! Reference: ' + (data.record?.verificationId || '');
          succBox.style.display = 'block';

          setTimeout(function() {
            window.location.reload();
          }, 1200);
        } catch (err) {
          closeReviewModal();
          const errBox = document.getElementById('formErrorBox');
          errBox.innerText = err.message || 'Error submitting verification.';
          errBox.style.display = 'block';
        } finally {
          btn.disabled = false;
          btnText.style.display = 'inline';
          spinner.style.display = 'none';
        }
      }

      function openAdminReviewModal(verifId, farmName, currentStatus) {
        document.getElementById('adminAuditVerifId').value = verifId;
        document.getElementById('adminAuditFarmName').innerText = farmName + ' (' + verifId + ')';
        document.getElementById('adminAuditDecision').value = currentStatus === 'NOT_STARTED' ? 'UNDER_REVIEW' : currentStatus;
        document.getElementById('adminReviewModal').style.display = 'flex';
      }

      function closeAdminReviewModal() {
        document.getElementById('adminReviewModal').style.display = 'none';
      }

      async function submitAdminDecision() {
        const verifId = document.getElementById('adminAuditVerifId').value;
        const decision = document.getElementById('adminAuditDecision').value;
        const feedback = document.getElementById('adminAuditFeedback').value.trim();
        const token = localStorage.getItem('matip_token');

        try {
          const res = await fetch('/api/v1/farmer/verification/review', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ verificationId: verifId, status: decision, reviewerFeedback: feedback }),
            credentials: 'same-origin'
          });
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update verification status');
          closeAdminReviewModal();
          window.location.reload();
        } catch (err) {
          alert('Error: ' + err.message);
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Farm Verification',
    description: 'Verify your farm land, agricultural commodities, and physical location',
    activeNavId: 'farm_verification',
    user: {
      ...userContext,
      accountType: userContext?.accountType || 'FARMER'
    },
    content
  });
}
