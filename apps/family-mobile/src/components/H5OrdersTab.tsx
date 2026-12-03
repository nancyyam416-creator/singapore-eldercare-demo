import { segmentedControlClass, segmentedOptionClass } from './segmentedControlStyles';
import React, { useEffect, useState } from 'react';
import { Order, ActivityLog, ReminderScenario, StoreCategoryScenario } from '../types';
import { H5ServiceDirectory } from './H5ServiceDirectory';
import { H5BookingConfirmation, ServiceAssistanceBadge } from './H5BookingConfirmation';
interface H5OrdersTabProps {
  initialRecordId?: string;
  onRecordOpened?: () => void;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  activities: ActivityLog[];
  setActivities: React.Dispatch<React.SetStateAction<ActivityLog[]>>;
  elderName: string;
  elderId: string;
  reminderScenario: ReminderScenario;
  openReminderSignal: number;
  storeCategoryScenario: StoreCategoryScenario;
  openStoreSignal: number;
  elderProject: string;
  communityId?: string;
}

export const H5OrdersTab: React.FC<H5OrdersTabProps> = ({ communityId, storeCategoryScenario, openStoreSignal, initialRecordId, onRecordOpened }) => {
  const [inDetail, setInDetail] = useState(false);
  const [section, setSection] = useState('directory');
  useEffect(() => { setSection(initialRecordId || storeCategoryScenario === 'records' ? 'records' : 'directory'); }, [storeCategoryScenario, openStoreSignal]);
  const previewCommunityId = storeCategoryScenario === 'alternate_community' ? 'COM-003' : storeCategoryScenario === 'empty' ? 'COM-002' : communityId;
  return <div id="h5-orders-tab" className="space-y-4 p-4">
    {!inDetail && <div className={segmentedControlClass}>{[['directory','特约服务'],['records','服务协助记录']].map(([id,label]) => <button key={id} onClick={() => setSection(id)} aria-pressed={section === id} className={segmentedOptionClass(section === id)}>{label}{id === 'records' && <ServiceAssistanceBadge/>}</button>)}</div>}
    {section === 'directory' ? <div key={`${storeCategoryScenario}-${openStoreSignal}-${communityId}`}><H5ServiceDirectory onDetailChange={setInDetail} communityId={previewCommunityId} disabledCategory={storeCategoryScenario === 'category_disabled' ? 'water' : undefined} loadError={storeCategoryScenario === 'load_error'}/></div> : <div key={openStoreSignal}><H5BookingConfirmation initialRecordId={initialRecordId} onRecordOpened={onRecordOpened} onDetailChange={setInDetail} visible inline resetSignal={0}/></div>}
  </div>;
};
