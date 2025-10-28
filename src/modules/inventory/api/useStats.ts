import { useQuery } from "@tanstack/react-query";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../../../app/firebase";
import type { Pc } from "../../../shared/types";

interface Stats {
  total: number;
  ok: number;
  maintenance: number;
  down: number;
}

interface Action {
  id: string;
  type: string;
  description: string;
  date: Date;
  performedBy: string;
  pcId: string;
  pcTag: string;
}

export const useStats = () => {
  const statsQuery = useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "pcs"));
      const pcs = snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      })) as Pc[];

      return {
        total: pcs.length,
        ok: pcs.filter((pc) => pc.status === "ok").length,
        maintenance: pcs.filter((pc) => pc.status === "maintenance").length,
        down: pcs.filter((pc) => pc.status === "down").length,
      } as Stats;
    },
  });

  const actionsQuery = useQuery({
    queryKey: ["latest-actions"],
    queryFn: async () => {
      const actionsRef = collection(db, "actions");
      const q = query(actionsRef, orderBy("date", "desc"), limit(5));
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => {
        const raw = doc.data() as any;
        let d: Date | undefined = undefined;
        if (raw.date) {
          // Firestore Timestamp has toDate(), but the value could also already be a JS Date
          if (typeof raw.date.toDate === 'function') {
            d = raw.date.toDate();
          } else if (raw.date instanceof Date) {
            d = raw.date;
          }
        }

        return {
          ...raw,
          id: doc.id,
          date: d,
        } as Action;
      });
    },
  });

  return {
    stats: statsQuery.data,
    isLoadingStats: statsQuery.isLoading,
    actions: actionsQuery.data || [],
    isLoadingActions: actionsQuery.isLoading,
  };
};