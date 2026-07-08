import { useEffect, useState } from 'react';
import { MapView } from '../features/map/components/MapView';
import { useLeads } from '../features/leads/hooks/useLeads';

export const MapPage = () => {
  const [savedOsIds, setSavedOsIds] = useState<Set<string>>(new Set());
  const [savedLeadMap, setSavedLeadMap] = useState<Record<string, string>>({});
  const [emailedOsIds, setEmailedOsIds] = useState<Set<string>>(new Set());
  const { data } = useLeads({ limit: 1000 });

  useEffect(() => {
    if (data?.leads) {
      const osIds = new Set<string>();
      const leadMap: Record<string, string> = {};
      const emailed = new Set<string>();
      data.leads.forEach((lead) => {
        if (lead.osmId) {
          osIds.add(lead.osmId);
          leadMap[lead.osmId] = lead._id;
          if (lead.emailHistory && lead.emailHistory.length > 0) {
            emailed.add(lead.osmId);
          }
        }
      });
      setSavedOsIds(osIds);
      setSavedLeadMap(leadMap);
      setEmailedOsIds(emailed);
    }
  }, [data]);

  return <MapView savedOsIds={savedOsIds} savedLeadMap={savedLeadMap} emailedOsIds={emailedOsIds} />;
};
