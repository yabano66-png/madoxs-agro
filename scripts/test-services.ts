import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { FarmService } from '../src/services/farm-service.ts';
import { ProductionService } from '../src/services/production-service.ts';
import { bootstrapData } from '../src/server.ts';

const repo = new MatipRepository();
bootstrapData(repo);
const authz = new AuthorizationService();
const auth = new AuthService(repo, authz);
const farmService = new FarmService(repo, authz);
const prodService = new ProductionService(repo, authz);

async function test() {
  const loginRes = await auth.login({ email: 'admin@madox.com', password: 'AdminPassword2026!' });
  const ctx = auth.getAuthContext(loginRes.session.token);
  console.log('Admin ctx roles:', ctx?.roles);

  try {
    console.log('Testing farm dashboard:');
    const f = (farmService as any).getFarmDashboard('frm_01', ctx);
    console.log('Farm dashboard success:', !!f);
  } catch (e: any) {
    console.error('Farm dashboard error:', e.message);
  }

  try {
    console.log('Testing production dashboard:');
    const p = (prodService as any).getProductionDashboard('cc_01', ctx);
    console.log('Production dashboard success:', !!p);
  } catch (e: any) {
    console.error('Production dashboard error:', e.message);
  }

  try {
    console.log('Testing field operations:');
    const defaultVisit = repo.getAllFieldVisits()[0];
    console.log('Default visit:', defaultVisit ? defaultVisit.visitId : 'none');
  } catch (e: any) {
    console.error('Field operations error:', e.message);
  }
}
test();
