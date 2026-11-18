/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';
import { getMaterialsDonorSource } from './projectMetrics';

export interface MaterialsStats {
  totalValue: number;
  totalQuantity: number;
  projectData: Array<{ name: string; value: number }>;
  donorData: Array<{ name: string; value: number }>;
  beneficiaryData: Array<{ name: string; qty: number; value: number }>;
  allMaterialsDetailed: Array<{
    id: string;
    reference: string;
    label: string;
    quantity: number;
    price: number;
    totalValue: number;
    projectName: string;
    donor: string;
    beneficiary: string;
  }>;
}

export function computeMaterialsStats(projects: Project[]): MaterialsStats {
  let totalValue = 0;
  let totalQuantity = 0;
  const valueByProject: Record<string, { name: string; value: number }> = {};
  const valueByDonor: Record<string, { name: string; value: number }> = {};
  const statsByBeneficiary: Record<string, { name: string; qty: number; value: number }> = {};
  const allMaterialsDetailed: MaterialsStats['allMaterialsDetailed'] = [];

  projects.forEach((p) => {
    const projName = p.type === 'bilateral' ? (p.acronym || p.name) : p.name;
    const donor = getMaterialsDonorSource(p);
    const mats = p.materials || [];

    mats.forEach((m) => {
      const val = (m.quantity || 0) * (m.price || 0);
      totalValue += val;
      totalQuantity += m.quantity || 0;

      const projKey = projName;
      if (!valueByProject[projKey]) {
        valueByProject[projKey] = { name: projName, value: 0 };
      }
      valueByProject[projKey].value += val;

      const donorKey = donor?.trim() || 'Non spécifié';
      if (!valueByDonor[donorKey]) {
        valueByDonor[donorKey] = { name: donorKey, value: 0 };
      }
      valueByDonor[donorKey].value += val;

      const benefKey = m.beneficiary?.trim() || 'Autre';
      if (!statsByBeneficiary[benefKey]) {
        statsByBeneficiary[benefKey] = { name: benefKey, qty: 0, value: 0 };
      }
      statsByBeneficiary[benefKey].qty += m.quantity || 0;
      statsByBeneficiary[benefKey].value += val;

      allMaterialsDetailed.push({
        id: m.id,
        reference: m.reference,
        label: m.label,
        quantity: m.quantity,
        price: m.price,
        totalValue: val,
        projectName: projName,
        donor: donorKey,
        beneficiary: benefKey
      });
    });
  });

  return {
    totalValue,
    totalQuantity,
    projectData: Object.values(valueByProject)
      .filter((v) => v.value > 0)
      .sort((a, b) => b.value - a.value),
    donorData: Object.values(valueByDonor)
      .filter((v) => v.value > 0)
      .sort((a, b) => b.value - a.value),
    beneficiaryData: Object.values(statsByBeneficiary)
      .filter((v) => v.qty > 0)
      .sort((a, b) => b.value - a.value),
    allMaterialsDetailed
  };
}
