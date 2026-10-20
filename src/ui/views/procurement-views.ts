import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderIcon } from '../icons.ts';

export function renderProcurementDashboard(data: any, userContext: any): string {
  const {
    requirements = [],
    quotations = [],
    awards = [],
    receiving = [],
    warehouses = []
  } = data;

  const warehouseOptions = warehouses.length > 0
    ? warehouses.map((w: any) => `<option value="${w.warehouseId}">${w.warehouseName} (${w.warehouseId})</option>`).join('')
    : `<option value="wh_001">Madox Central Silo Complex (wh_001)</option>`;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Organizational Procurement</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            Manage sourcing requirements, supplier quotations, awards, and authoritative warehouse receiving.
          </p>
        </div>
        <div style="display: flex; gap: 0.75rem;">
          <button type="button" class="mx-btn mx-btn-primary" onclick="openNewRequirementModal()" style="display: inline-flex; align-items: center; gap: 0.45rem;">
            ${renderIcon('plus', { size: 16 })}
            <span>New Requirement</span>
          </button>
        </div>
      </header>

      <div id="proc-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Open Requirements', content: `<h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary);">${requirements.length}</h3>` })}
        ${renderCard({ title: 'Active Supplier Awards', content: `<h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary);">${awards.length}</h3>` })}
        ${renderCard({ title: 'Total Accepted Intake (MT)', content: `<h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-success);">${receiving.reduce((sum: number, r: any) => sum + Number(r.acceptedQuantityMt || 0), 0)} MT</h3>` })}
      </div>

      ${renderCard({
        title: 'Procurement Requirements & Sourcing Workflow',
        content: requirements.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No procurement requirements submitted yet. Click "+ New Requirement" to start a sourcing cycle.</p>' : renderTable({
          columns: [
            { key: 'id', header: 'Req ID' },
            { key: 'commodity', header: 'Commodity' },
            { key: 'required', header: 'Required (MT)' },
            { key: 'location', header: 'Delivery Location' },
            { key: 'date', header: 'Target Date' },
            { key: 'status', header: 'Status' },
            { key: 'action', header: 'Workflow Actions' }
          ],
          data: requirements.map((req: any) => ({
            id: `<code>${req.requirementId}</code>`,
            commodity: `<strong>${req.commodityCode}</strong>`,
            required: `${req.requiredQuantityMt} MT`,
            location: req.deliveryLocation || 'Central Facility',
            date: req.targetDeliveryDate,
            status: renderBadge({ 
              label: req.status, 
              tone: req.status === 'COMPLETED' ? 'success' : (req.status === 'AWARDED' ? 'info' : 'warning') 
            }),
            action: `
              <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                ${req.status === 'SUBMITTED' ? `<button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="handleApproveRequirement('${req.requirementId}', 'SOURCING', this)" style="display: inline-flex; align-items: center; gap: 0.25rem;">${renderIcon('check', { size: 12 })} <span>Approve Sourcing</span></button>` : ''}
                ${(req.status === 'SUBMITTED' || req.status === 'SOURCING') ? `<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openAwardModal('${req.requirementId}', '${req.commodityCode}', ${req.requiredQuantityMt}, '${req.targetDeliveryDate}')" style="display: inline-flex; align-items: center; gap: 0.25rem;">${renderIcon('shopping-bag', { size: 12 })} <span>Award Supplier</span></button>` : ''}
                ${req.status === 'AWARDED' || req.status === 'RECEIVING' || req.status === 'COMPLETED' ? `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">Awarded</span>` : ''}
              </div>
            `
          }))
        })
      })}

      ${renderCard({
        title: 'Supplier Awards & Goods Receiving',
        content: awards.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No supplier awards issued yet. Award an open requirement above to generate a procurement order.</p>' : renderTable({
          columns: [
            { key: 'awardId', header: 'Award ID' },
            { key: 'reqId', header: 'Requirement' },
            { key: 'supplier', header: 'Supplier Party' },
            { key: 'qty', header: 'Awarded (MT)' },
            { key: 'value', header: 'Total Value' },
            { key: 'order', header: 'Order Link' },
            { key: 'action', header: 'Intake Action' }
          ],
          data: awards.map((awd: any) => ({
            awardId: `<code>${awd.awardId}</code>`,
            reqId: `<code>${awd.requirementId}</code>`,
            supplier: awd.supplierPartyId,
            qty: `${awd.awardedQuantityMt} MT`,
            value: `${awd.currency || '₦'}${Number(awd.awardedTotalValue || 0).toLocaleString()}`,
            order: awd.orderId ? `<a href="/orders/${awd.orderId}" style="color: var(--mx-brand-primary); text-decoration: underline;">${awd.orderId}</a>` : '-',
            action: `<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openReceivingModal('${awd.awardId}', ${awd.awardedQuantityMt})" style="display: inline-flex; align-items: center; gap: 0.25rem;">${renderIcon('package', { size: 12 })} <span>Record Receiving</span></button>`
          }))
        })
      })}
      
      ${renderCard({
        title: 'Authoritative Receiving Log',
        content: receiving.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No goods receiving events recorded yet.</p>' : renderTable({
          columns: [
            { key: 'id', header: 'Receiving ID' },
            { key: 'commodity', header: 'Commodity' },
            { key: 'accepted', header: 'Accepted (MT)' },
            { key: 'rejected', header: 'Rejected (MT)' },
            { key: 'lot', header: 'Generated Traceable Lot' },
            { key: 'date', header: 'Date' }
          ],
          data: receiving.map((recv: any) => ({
            id: `<code>${recv.receivingId}</code>`,
            commodity: recv.commodityCode,
            accepted: `<strong>${recv.acceptedQuantityMt} MT</strong>`,
            rejected: `${recv.rejectedQuantityMt} MT`,
            lot: recv.lotId ? `<a href="/inventory/lots/${recv.lotId}/traceability" style="color: var(--mx-brand-primary); text-decoration: underline;">${recv.lotId}</a>` : '-',
            date: new Date(recv.receivedAt).toLocaleDateString()
          }))
        })
      })}
    </div>

    <!-- New Procurement Requirement Modal -->
    <div id="proc-req-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Create Procurement Requirement</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeNewRequirementModal()">Cancel</button>
        </div>
        <form onsubmit="submitNewRequirement(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Commodity</label>
            <select id="pr-commodity" class="mx-input" style="width: 100%;" required>
              <option value="MZ_01">Yellow Maize (MZ_01)</option>
              <option value="WH_MZ_01">White Maize (WH_MZ_01)</option>
              <option value="SY_01">Soybean (SY_01)</option>
              <option value="SB_01">Soybean Grade 1 (SB_01)</option>
              <option value="RC_01">Paddy Rice (RC_01)</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Required Quantity (MT)</label>
              <input id="pr-qty" type="number" min="1" step="0.5" class="mx-input" style="width: 100%;" placeholder="100" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Target Delivery Date</label>
              <input id="pr-date" type="date" class="mx-input" style="width: 100%;" value="${new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]}" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Delivery Location</label>
              <input id="pr-location" type="text" class="mx-input" style="width: 100%;" placeholder="Kaduna Central Silo" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Target Budget (₦)</label>
              <input id="pr-budget" type="number" min="0" step="1000" class="mx-input" style="width: 100%;" placeholder="45000000" />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeNewRequirementModal()">Cancel</button>
            <button type="submit" id="btn-submit-req" class="mx-btn mx-btn--primary">Submit Requirement</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Supplier Award Modal -->
    <div id="proc-award-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Issue Supplier Procurement Award</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeAwardModal()">Cancel</button>
        </div>
        <form onsubmit="submitSupplierAward(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <input type="hidden" id="awd-req-id" />
          <input type="hidden" id="awd-delivery-date" />
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Supplier Party ID</label>
            <input id="awd-supplier" type="text" class="mx-input" style="width: 100%;" value="pty_vendor_001" required />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Awarded Quantity (MT)</label>
              <input id="awd-qty" type="number" min="0.5" step="0.5" class="mx-input" style="width: 100%;" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Agreed Unit Price (₦ / MT)</label>
              <input id="awd-price" type="number" min="100" step="100" class="mx-input" style="width: 100%;" value="420000" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeAwardModal()">Cancel</button>
            <button type="submit" id="btn-submit-award" class="mx-btn mx-btn--primary">Confirm Award & Create Order</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Goods Receiving Modal -->
    <div id="proc-recv-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Record Procurement Goods Receiving</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeReceivingModal()">Cancel</button>
        </div>
        <form onsubmit="submitProcurementReceiving(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <input type="hidden" id="rcv-award-id" />
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Destination Warehouse</label>
            <select id="rcv-warehouse" class="mx-input" style="width: 100%;" required>
              ${warehouseOptions}
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.6rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Received (MT)</label>
              <input id="rcv-total" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Accepted (MT)</label>
              <input id="rcv-accepted" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Rejected (MT)</label>
              <input id="rcv-rejected" type="number" min="0" step="0.1" class="mx-input" style="width: 100%;" value="0" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeReceivingModal()">Cancel</button>
            <button type="submit" id="btn-submit-recv" class="mx-btn mx-btn--primary">Record Intake & Generate Lot</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showProcBanner(msg, isError) {
        var el = document.getElementById('proc-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openNewRequirementModal() {
        document.getElementById('proc-req-modal').style.display = 'flex';
      }
      function closeNewRequirementModal() {
        document.getElementById('proc-req-modal').style.display = 'none';
      }

      function openAwardModal(reqId, commodity, qty, deliveryDate) {
        document.getElementById('awd-req-id').value = reqId;
        document.getElementById('awd-qty').value = qty;
        document.getElementById('awd-delivery-date').value = deliveryDate || '';
        document.getElementById('proc-award-modal').style.display = 'flex';
      }
      function closeAwardModal() {
        document.getElementById('proc-award-modal').style.display = 'none';
      }

      function openReceivingModal(awardId, maxQty) {
        document.getElementById('rcv-award-id').value = awardId;
        document.getElementById('rcv-total').value = maxQty;
        document.getElementById('rcv-accepted').value = maxQty;
        document.getElementById('rcv-rejected').value = 0;
        document.getElementById('proc-recv-modal').style.display = 'flex';
      }
      function closeReceivingModal() {
        document.getElementById('proc-recv-modal').style.display = 'none';
      }

      async function submitNewRequirement(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-req');
        btn.disabled = true;
        btn.textContent = 'Submitting...';
        try {
          var res = await fetch('/api/v1/procurement/requirements', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              commodityCode: document.getElementById('pr-commodity').value,
              requiredQuantityMt: parseFloat(document.getElementById('pr-qty').value),
              targetDeliveryDate: document.getElementById('pr-date').value,
              deliveryLocation: document.getElementById('pr-location').value.trim(),
              budgetAmount: parseFloat(document.getElementById('pr-budget').value) || undefined,
              currency: 'NGN'
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to create requirement');
          closeNewRequirementModal();
          showProcBanner('Procurement requirement ' + payload.requirementId + ' created. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showProcBanner(err.message || 'Failed to submit requirement.', true);
          btn.disabled = false;
          btn.textContent = 'Submit Requirement';
        }
      }

      async function handleApproveRequirement(reqId, status, btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/procurement/requirements/' + encodeURIComponent(reqId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: status })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update requirement status');
          showProcBanner('Requirement ' + reqId + ' moved to ' + payload.status + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showProcBanner(err.message || 'Status update failed.', true);
          btn.disabled = false;
        }
      }

      async function submitSupplierAward(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-award');
        btn.disabled = true;
        btn.textContent = 'Awarding...';
        try {
          var res = await fetch('/api/v1/procurement/awards', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              requirementId: document.getElementById('awd-req-id').value,
              supplierPartyId: document.getElementById('awd-supplier').value.trim(),
              quantityMt: parseFloat(document.getElementById('awd-qty').value),
              unitPrice: parseFloat(document.getElementById('awd-price').value),
              currency: 'NGN',
              deliveryDate: document.getElementById('awd-delivery-date').value
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to award procurement');
          closeAwardModal();
          showProcBanner('Award ' + payload.award.awardId + ' issued and Order ' + payload.order.orderNumber + ' generated! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showProcBanner(err.message || 'Failed to award supplier.', true);
          btn.disabled = false;
          btn.textContent = 'Confirm Award & Create Order';
        }
      }

      async function submitProcurementReceiving(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-recv');
        btn.disabled = true;
        btn.textContent = 'Recording Intake...';
        try {
          var res = await fetch('/api/v1/procurement/receiving', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              awardId: document.getElementById('rcv-award-id').value,
              warehouseId: document.getElementById('rcv-warehouse').value,
              receivedQuantityMt: parseFloat(document.getElementById('rcv-total').value),
              acceptedQuantityMt: parseFloat(document.getElementById('rcv-accepted').value),
              rejectedQuantityMt: parseFloat(document.getElementById('rcv-rejected').value) || 0
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to record receiving');
          closeReceivingModal();
          showProcBanner('Goods received! Generated Lot ' + payload.lotId + ' and updated warehouse inventory ledger. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 700);
        } catch (err) {
          showProcBanner(err.message || 'Failed to record goods receiving.', true);
          btn.disabled = false;
          btn.textContent = 'Record Intake & Generate Lot';
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Procurement Dashboard',
    description: 'Enterprise Procurement System',
    activeNavId: 'procurement',
    user: userContext,
    content
  });
}

