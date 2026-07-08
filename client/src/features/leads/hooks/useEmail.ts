import { useMutation } from '@tanstack/react-query';
import api from '../../../lib/api';
import toast from 'react-hot-toast';

export const useGenerateEmailDraft = () => {
  return useMutation({
    mutationFn: async (leadId: string) => {
      const response = await api.post('/email/generate-draft', { leadId });
      return response.data as { subject: string; body: string };
    },
    onError: () => {
      toast.error('Failed to generate email draft');
    },
  });
};

export const useSendEmail = () => {
  return useMutation({
    mutationFn: async (data: {
      leadId: string;
      subject?: string;
      body?: string;
    }) => {
      const response = await api.post('/email/send', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Email sent successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send email');
    },
  });
};

export const useDiscoverEmail = () => {
  return useMutation({
    mutationFn: async (leadId: string) => {
      const response = await api.post('/leads/discover-email', { leadId });
      return response.data as {
        email: string | null;
        source: 'website' | 'pattern' | 'web_search' | null;
        candidates: Array<{ email: string; source: string }>;
      };
    },
    onError: () => {
      toast.error('Failed to discover email');
    },
  });
};
