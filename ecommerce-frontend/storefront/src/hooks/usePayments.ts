"use client";

import { useCallback, useState } from "react";
import { createPayment } from "@/api/payments";
import toast from "react-hot-toast";

export const usePayments = () => {
  const [loading, setLoading] = useState(false);

  const pay = useCallback(async (payload: any) => {
    try {
      setLoading(true);

      const data = await createPayment(payload);

      toast.success("Payment initiated successfully");

      return data;
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
        "Payment failed"
      );

      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    pay,
  };
};
