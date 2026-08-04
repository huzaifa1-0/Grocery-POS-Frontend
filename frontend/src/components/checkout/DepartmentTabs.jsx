import React from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useTranslation } from '../../i18n';

export function DepartmentTabs() {
  const { activeDept, setActiveDept } = useCartStore();
  const { departments } = useCatalogStore();
  const { t } = useTranslation();

  const allTab = { id: 'all', en: 'All Departments', ur: 'تمام شعبے', icon: '🏪' };
  const list = [allTab, ...departments];

  return (
    <div className="dept-tabs">
      {list.map((d) => (
        <button
          key={d.id}
          type="button"
          className={`dept-tab ${activeDept === d.id ? 'active' : ''}`}
          onClick={() => setActiveDept(d.id)}
        >
          <span>{d.icon}</span>
          <span>{t(d.en, d.ur)}</span>
        </button>
      ))}
    </div>
  );
}
