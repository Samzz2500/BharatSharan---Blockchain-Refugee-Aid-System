/**
 * Seed script — run with: truffle exec scripts/seed.js --network ganache
 *
 * Seeds:
 * - 5 refugees (registered by government)
 * - 2 NGOs (Red Cross India, UNHCR India)
 * - Aid requests for each refugee
 * - Approves some requests and assigns NGOs
 */

const RefugeeSystem = artifacts.require('RefugeeSystem');

const REFUGEES = [
  { name: 'Ahmad Al-Hassan',    country: 'Syria',       dob: '1990-03-15', gender: 'Male',   contact: '+91-9876543210', status: 'Active' },
  { name: 'Fatima Noor',        country: 'Afghanistan', dob: '1995-07-22', gender: 'Female', contact: '+91-9876543211', status: 'Active' },
  { name: 'Ravi Kumar Sharma',  country: 'Myanmar',     dob: '1988-11-08', gender: 'Male',   contact: '+91-9876543212', status: 'Pending' },
  { name: 'Amara Diallo',       country: 'Somalia',     dob: '2000-01-30', gender: 'Female', contact: '+91-9876543213', status: 'Active' },
  { name: 'Tenzin Dorje',       country: 'Tibet',       dob: '1975-05-12', gender: 'Male',   contact: '+91-9876543214', status: 'Relocated' },
];

const AID_REQUESTS = [
  { refugeeIndex: 0, type: 'Food',     desc: 'Family of 4 needs weekly food supplies' },
  { refugeeIndex: 0, type: 'Medical',  desc: 'Requires diabetes medication monthly' },
  { refugeeIndex: 1, type: 'Shelter',  desc: 'Temporary accommodation needed in Delhi' },
  { refugeeIndex: 1, type: 'Education',desc: 'Children need school enrollment support' },
  { refugeeIndex: 2, type: 'Legal Aid',desc: 'Asylum application legal assistance needed' },
  { refugeeIndex: 3, type: 'Clothing', desc: 'Winter clothing for family of 3' },
  { refugeeIndex: 4, type: 'Cash',     desc: 'Emergency cash assistance for relocation' },
];

module.exports = async function(callback) {
  try {
    const accounts = await web3.eth.getAccounts();
    const gov = accounts[0];   // deployer = government
    const ngo1 = accounts[1];  // Red Cross India
    const ngo2 = accounts[2];  // UNHCR India
    const ref1 = accounts[3];  // Refugee wallet 1
    const ref2 = accounts[4];  // Refugee wallet 2

    const contract = await RefugeeSystem.deployed();

    console.log('\n🏛️  Government account:', gov);
    console.log('🤝 NGO 1 (Red Cross):', ngo1);
    console.log('🤝 NGO 2 (UNHCR):', ngo2);
    console.log('👤 Refugee wallet 1:', ref1);
    console.log('👤 Refugee wallet 2:', ref2);

    // ── Register NGOs ──────────────────────────────────────────────────────
    console.log('\n📋 Registering NGOs...');

    await contract.registerNGO(
      ngo1, 'Red Cross India',
      ['Food', 'Medical', 'Clothing', 'Shelter'],
      { from: gov }
    );
    console.log('  ✓ Red Cross India registered');

    await contract.registerNGO(
      ngo2, 'UNHCR India',
      ['Legal Aid', 'Cash', 'Education', 'Shelter'],
      { from: gov }
    );
    console.log('  ✓ UNHCR India registered');

    // ── Register Refugees (by government) ─────────────────────────────────
    console.log('\n👥 Registering refugees...');
    const refugeeIds = [];

    for (let i = 0; i < REFUGEES.length; i++) {
      const r = REFUGEES[i];
      await contract.addRefugee(
        r.name, r.country, r.dob, r.gender, r.contact, r.status,
        { from: gov }
      );
      const count = await contract.refugeeCount();
      refugeeIds.push(Number(count));
      console.log(`  ✓ #${count} ${r.name} (${r.country})`);
    }

    // ── Verify first 3 refugees ────────────────────────────────────────────
    console.log('\n✅ Verifying refugees...');
    for (let i = 0; i < 3; i++) {
      await contract.govVerifyRefugee(refugeeIds[i], { from: gov });
      console.log(`  ✓ Verified refugee #${refugeeIds[i]}`);
    }

    // ── Self-register refugee wallets ──────────────────────────────────────
    console.log('\n🔗 Self-registering refugee wallets...');

    await contract.selfRegisterAsRefugee({ from: ref1 });
    await contract.selfAddRefugee(
      'Priya Mehta', 'Sri Lanka', '1993-08-14', 'Female', '+91-9876543215',
      { from: ref1 }
    );
    console.log('  ✓ Priya Mehta registered via wallet', ref1);

    await contract.selfRegisterAsRefugee({ from: ref2 });
    await contract.selfAddRefugee(
      'Mohammed Iqbal', 'Bangladesh', '1985-12-03', 'Male', '+91-9876543216',
      { from: ref2 }
    );
    console.log('  ✓ Mohammed Iqbal registered via wallet', ref2);

    // ── Submit aid requests (from refugee wallets) ─────────────────────────
    console.log('\n📤 Submitting aid requests from refugee wallets...');

    await contract.submitAidRequest('Food', 'Need weekly ration for family of 5', { from: ref1 });
    await contract.submitAidRequest('Medical', 'Require prenatal care and medicines', { from: ref1 });
    await contract.submitAidRequest('Shelter', 'Temporary housing needed in Mumbai', { from: ref2 });
    await contract.submitAidRequest('Legal Aid', 'Need help with visa extension', { from: ref2 });
    console.log('  ✓ 4 aid requests submitted');

    // ── Government approves and assigns NGOs ──────────────────────────────
    console.log('\n🏛️  Approving aid requests and assigning NGOs...');

    // Get refugee IDs for self-registered wallets
    const ref1Id = Number(await contract.walletToRefugeeId(ref1));
    const ref2Id = Number(await contract.walletToRefugeeId(ref2));

    // Approve Food request for ref1 → Red Cross
    await contract.approveAndAssignNGO(ref1Id, 0, ngo1, 'Approved — Red Cross to provide weekly ration', { from: gov });
    console.log(`  ✓ Refugee #${ref1Id} Food request → Red Cross India`);

    // Approve Shelter request for ref2 → UNHCR
    await contract.approveAndAssignNGO(ref2Id, 0, ngo2, 'Approved — UNHCR to arrange temporary shelter', { from: gov });
    console.log(`  ✓ Refugee #${ref2Id} Shelter request → UNHCR India`);

    // ── NGO fulfills one request ───────────────────────────────────────────
    console.log('\n🤝 NGO fulfilling requests...');

    await contract.fulfillRequest(ref1Id, 0, 'Delivered 2 weeks of food supplies on 01-Apr-2026', { from: ngo1 });
    console.log(`  ✓ Red Cross fulfilled Food request for refugee #${ref1Id}`);

    // ── Summary ────────────────────────────────────────────────────────────
    const totalRefugees = Number(await contract.refugeeCount());
    const totalAid = Number(await contract.totalAidCount());
    const ngoCount = Number(await contract.getNGOCount());

    console.log('\n🎉 Seed complete!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`  Total refugees:  ${totalRefugees}`);
    console.log(`  Total NGOs:      ${ngoCount}`);
    console.log(`  Aid fulfilled:   ${totalAid}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n📌 Wallet roles:');
    console.log(`  Government:  ${gov}  (Ganache account 0)`);
    console.log(`  NGO 1:       ${ngo1}  (Ganache account 1) — Red Cross India`);
    console.log(`  NGO 2:       ${ngo2}  (Ganache account 2) — UNHCR India`);
    console.log(`  Refugee 1:   ${ref1}  (Ganache account 3) — Priya Mehta`);
    console.log(`  Refugee 2:   ${ref2}  (Ganache account 4) — Mohammed Iqbal`);
    console.log('\n💡 Import these private keys into MetaMask to test each portal.');

    callback();
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    callback(err);
  }
};
