export type EffectiveProfile =
  | 'SUPERADMIN'
  | 'ADMIN_LOKAL'
  | 'DOKTER'
  | 'STAFF:PERAWAT'
  | 'STAFF:RESEPSIONIS'
  | 'PASIEN'
  | string;

export type ModuleKey =
  | 'ringkasan'
  | 'admisi'
  | 'igd-ranap'
  | 'klinis'
  | 'farmasi-kasir'
  | 'manajemen';

export interface RolePermissions {
  roleLabel: string;
  modules: ModuleKey[];
  // Admisi & Pasien
  admisiSubtabs: Array<'pasien' | 'antrean' | 'jadwal'>;
  canWalkInPasien: boolean;
  canEditPasien: boolean;
  canManageJadwal: boolean;
  canUpdateAntreanStatus: boolean;
  canCancelReservasi: boolean;
  // IGD, Ranap, OK & Ambulans
  igdRanapSubtabs: Array<'igd' | 'ranap' | 'operasi' | 'ambulans'>;
  canViewTriaseQueue: boolean;
  canInputTriase: boolean;
  canAdmisiBed: boolean;
  canPindahBed: boolean;
  canVisiteDanPulang: boolean;
  canBedMaintenance: boolean;
  canScheduleOperasi: boolean;
  canUpdateOperasi: boolean;
  canManageAmbulans: boolean;
  canDispatchAmbulans: boolean;
  canCancelKunjungan: boolean;
  // Klinis & Penunjang
  klinisSubtabs: Array<'rme' | 'penunjang'>;
  canWriteSoap: boolean;
  canOrderPenunjang: boolean;
  canInputHasilPenunjang: boolean;
  // Farmasi & Kasir
  farmasiKasirSubtabs: Array<'obat' | 'resep' | 'kasir' | 'klaim'>;
  canManageObat: boolean;
  canDispenseResep: boolean;
  canUseKasir: boolean;
  // Manajemen, SDM, Mutu & Audit
  manajemenSubtabs: Array<'sdm' | 'fasilitas' | 'mutu-aset' | 'audit-laporan'>;
  canManageStaf: boolean;
  canDeleteStaf: boolean;
  canCreateAkunStaf: boolean;
  canCreateRuangan: boolean;
  canManageUnitPoli: boolean;
  canManageLayanan: boolean;
  canManageAset: boolean;
  canAuditDanLaporan: boolean;
}

export function getRolePermissions(profile: EffectiveProfile): RolePermissions {
  switch (profile) {
    case 'SUPERADMIN':
      return {
        roleLabel: 'Superadmin Rumah Sakit',
        modules: ['ringkasan', 'admisi', 'igd-ranap', 'klinis', 'farmasi-kasir', 'manajemen'],
        admisiSubtabs: ['pasien', 'antrean', 'jadwal'],
        canWalkInPasien: true,
        canEditPasien: true,
        canManageJadwal: true,
        canUpdateAntreanStatus: true,
        canCancelReservasi: true,
        igdRanapSubtabs: ['igd', 'ranap', 'operasi', 'ambulans'],
        canViewTriaseQueue: true,
        canInputTriase: true,
        canAdmisiBed: true,
        canPindahBed: true,
        canVisiteDanPulang: true,
        canBedMaintenance: true,
        canScheduleOperasi: true,
        canUpdateOperasi: true,
        canManageAmbulans: true,
        canDispatchAmbulans: true,
        canCancelKunjungan: true,
        klinisSubtabs: ['rme', 'penunjang'],
        canWriteSoap: true,
        canOrderPenunjang: true,
        canInputHasilPenunjang: true,
        farmasiKasirSubtabs: ['obat', 'resep', 'kasir', 'klaim'],
        canManageObat: true,
        canDispenseResep: true,
        canUseKasir: true,
        manajemenSubtabs: ['sdm', 'fasilitas', 'mutu-aset', 'audit-laporan'],
        canManageStaf: true,
        canDeleteStaf: true,
        canCreateAkunStaf: true,
        canCreateRuangan: true,
        canManageUnitPoli: true,
        canManageLayanan: true,
        canManageAset: true,
        canAuditDanLaporan: true
      };

    case 'ADMIN_LOKAL':
      return {
        roleLabel: 'Admin Manajemen RS',
        modules: ['ringkasan', 'admisi', 'igd-ranap', 'farmasi-kasir', 'manajemen'],
        admisiSubtabs: ['pasien', 'antrean', 'jadwal'],
        canWalkInPasien: true,
        canEditPasien: true,
        canManageJadwal: true,
        canUpdateAntreanStatus: true,
        canCancelReservasi: true,
        igdRanapSubtabs: ['igd', 'ranap', 'operasi', 'ambulans'],
        canViewTriaseQueue: false,
        canInputTriase: false,
        canAdmisiBed: false,
        canPindahBed: false,
        canVisiteDanPulang: false,
        canBedMaintenance: true,
        canScheduleOperasi: false,
        canUpdateOperasi: false,
        canManageAmbulans: true,
        canDispatchAmbulans: true,
        canCancelKunjungan: true,
        klinisSubtabs: [],
        canWriteSoap: false,
        canOrderPenunjang: false,
        canInputHasilPenunjang: false,
        farmasiKasirSubtabs: ['obat', 'resep', 'kasir', 'klaim'],
        canManageObat: true,
        canDispenseResep: true,
        canUseKasir: true,
        manajemenSubtabs: ['sdm', 'fasilitas', 'mutu-aset', 'audit-laporan'],
        canManageStaf: true,
        canDeleteStaf: true,
        canCreateAkunStaf: false,
        canCreateRuangan: true,
        canManageUnitPoli: true,
        canManageLayanan: true,
        canManageAset: true,
        canAuditDanLaporan: true
      };

    case 'DOKTER':
      return {
        roleLabel: 'Dokter Spesialis / DPJP',
        modules: ['ringkasan', 'admisi', 'igd-ranap', 'klinis', 'farmasi-kasir', 'manajemen'],
        admisiSubtabs: ['antrean', 'jadwal'],
        canWalkInPasien: false,
        canEditPasien: false,
        canManageJadwal: false,
        canUpdateAntreanStatus: true,
        canCancelReservasi: false,
        igdRanapSubtabs: ['igd', 'ranap', 'operasi'],
        canViewTriaseQueue: true,
        canInputTriase: true,
        canAdmisiBed: false,
        canPindahBed: false,
        canVisiteDanPulang: true,
        canBedMaintenance: false,
        canScheduleOperasi: true,
        canUpdateOperasi: true,
        canManageAmbulans: false,
        canDispatchAmbulans: false,
        canCancelKunjungan: false,
        klinisSubtabs: ['rme', 'penunjang'],
        canWriteSoap: true,
        canOrderPenunjang: true,
        canInputHasilPenunjang: true,
        farmasiKasirSubtabs: ['obat'],
        canManageObat: false,
        canDispenseResep: false,
        canUseKasir: false,
        manajemenSubtabs: ['mutu-aset', 'fasilitas'],
        canManageStaf: false,
        canDeleteStaf: false,
        canCreateAkunStaf: false,
        canCreateRuangan: false,
        canManageUnitPoli: false,
        canManageLayanan: false,
        canManageAset: false,
        canAuditDanLaporan: false
      };

    case 'STAFF:PERAWAT':
      return {
        roleLabel: 'Perawat IGD & Rawat Inap',
        modules: ['ringkasan', 'igd-ranap', 'klinis', 'admisi', 'farmasi-kasir', 'manajemen'],
        admisiSubtabs: ['antrean', 'jadwal'],
        canWalkInPasien: false,
        canEditPasien: false,
        canManageJadwal: false,
        canUpdateAntreanStatus: true,
        canCancelReservasi: false,
        igdRanapSubtabs: ['igd', 'ranap', 'operasi'],
        canViewTriaseQueue: true,
        canInputTriase: true,
        canAdmisiBed: true,
        canPindahBed: true,
        canVisiteDanPulang: true,
        canBedMaintenance: true,
        canScheduleOperasi: false,
        canUpdateOperasi: true,
        canManageAmbulans: false,
        canDispatchAmbulans: false,
        canCancelKunjungan: false,
        klinisSubtabs: ['rme', 'penunjang'],
        canWriteSoap: true,
        canOrderPenunjang: false,
        canInputHasilPenunjang: true,
        farmasiKasirSubtabs: ['obat', 'resep'],
        canManageObat: false,
        canDispenseResep: true,
        canUseKasir: false,
        manajemenSubtabs: ['mutu-aset', 'fasilitas'],
        canManageStaf: false,
        canDeleteStaf: false,
        canCreateAkunStaf: false,
        canCreateRuangan: false,
        canManageUnitPoli: false,
        canManageLayanan: false,
        canManageAset: false,
        canAuditDanLaporan: false
      };

    case 'STAFF:RESEPSIONIS':
    default:
      return {
        roleLabel: 'Petugas Admisi, Kasir & Ambulans',
        modules: ['ringkasan', 'admisi', 'igd-ranap', 'farmasi-kasir', 'manajemen'],
        admisiSubtabs: ['pasien', 'antrean', 'jadwal'],
        canWalkInPasien: true,
        canEditPasien: true,
        canManageJadwal: false,
        canUpdateAntreanStatus: true,
        canCancelReservasi: true,
        igdRanapSubtabs: ['igd', 'ranap', 'ambulans'],
        canViewTriaseQueue: false,
        canInputTriase: false,
        canAdmisiBed: true,
        canPindahBed: false,
        canVisiteDanPulang: false,
        canBedMaintenance: true,
        canScheduleOperasi: false,
        canUpdateOperasi: false,
        canManageAmbulans: false,
        canDispatchAmbulans: true,
        canCancelKunjungan: true,
        klinisSubtabs: [],
        canWriteSoap: false,
        canOrderPenunjang: false,
        canInputHasilPenunjang: false,
        farmasiKasirSubtabs: ['kasir', 'klaim'],
        canManageObat: false,
        canDispenseResep: false,
        canUseKasir: true,
        manajemenSubtabs: ['mutu-aset', 'fasilitas'],
        canManageStaf: false,
        canDeleteStaf: false,
        canCreateAkunStaf: false,
        canCreateRuangan: false,
        canManageUnitPoli: false,
        canManageLayanan: false,
        canManageAset: false,
        canAuditDanLaporan: false
      };
  }
}
