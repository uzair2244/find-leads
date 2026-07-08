import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../lib/api';

interface ZoneBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export const useZones = (status?: string) => {
  return useQuery({
    queryKey: ['zones', status],
    queryFn: async () => {
      const params: any = {};
      if (status) params.status = status;
      const response = await api.get('/zones', { params });
      return response.data;
    },
  });
};

export const useZone = (id: string | null) => {
  return useQuery({
    queryKey: ['zone', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.get(`/zones/${id}`);
      return response.data.zone;
    },
    enabled: !!id,
  });
};

export const useCreateZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name?: string;
      bounds: ZoneBounds;
      category?: string;
      searchText?: string;
      results?: any[];
    }) => {
      const response = await api.post('/zones', data);
      return response.data.zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
    },
  });
};

export const useUpdateZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name?: string; status?: string } }) => {
      const response = await api.put(`/zones/${id}`, data);
      return response.data.zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
    },
  });
};

export const useDeleteZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/zones/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
    },
  });
};

export const useAddLeadToZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ zoneId, leadId }: { zoneId: string; leadId: string }) => {
      const response = await api.post(`/zones/${zoneId}/leads`, { leadId });
      return response.data.zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
    },
  });
};

export const useRemoveLeadFromZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ zoneId, leadId }: { zoneId: string; leadId: string }) => {
      const response = await api.delete(`/zones/${zoneId}/leads/${leadId}`);
      return response.data.zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zones'] });
    },
  });
};

export const useZoneLeads = (zoneId: string | null) => {
  return useQuery({
    queryKey: ['zoneLeads', zoneId],
    queryFn: async () => {
      if (!zoneId) return [];
      const response = await api.get(`/zones/${zoneId}/leads`);
      return response.data.leads;
    },
    enabled: !!zoneId,
  });
};
