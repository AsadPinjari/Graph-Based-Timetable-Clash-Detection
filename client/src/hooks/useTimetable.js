/**
 * Timetable Context
 * Global state: classes, clashes, loading, graph data
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import { classAPI, clashAPI, graphAPI } from '../services/api';
import { detectAllClashes, getClashingIds } from '../utils/clashDetector';

const TimetableContext = createContext(null);

export const TimetableProvider = ({ children }) => {
  const [classes,     setClasses]     = useState([]);
  const [clashes,     setClashes]     = useState([]);
  const [clashingIds, setClashingIds] = useState(new Set());
  const [graphData,   setGraphData]   = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [graphLoading,setGraphLoading]= useState(false);
  const [serverOnline,setServerOnline]= useState(true);

  // ─── Refresh classes from server ───────────────────────────────────────────
  const refreshClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await classAPI.getAll();
      const list = res.data.data || [];
      setClasses(list);

      // Compute clashes on the frontend immediately (no extra API call)
      const detected = detectAllClashes(list);
      setClashes(detected);
      setClashingIds(getClashingIds(detected));
      setServerOnline(true);
    } catch (err) {
      setServerOnline(false);
      console.warn('Server offline, using local state');
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Refresh graph data ────────────────────────────────────────────────────
  const refreshGraph = useCallback(async () => {
    setGraphLoading(true);
    try {
      const res = await graphAPI.getGraph();
      setGraphData(res.data.data);
    } catch (err) {
      console.warn('Graph fetch failed');
    } finally {
      setGraphLoading(false);
    }
  }, []);

  // ─── Add a class ───────────────────────────────────────────────────────────
  const addClass = useCallback(async (classData) => {
    const loadId = toast.loading('Adding class...');
    try {
      const res = await classAPI.create(classData);
      const newClass = res.data.data;
      const clashInfo = res.data.clashInfo;

      setClasses(prev => {
        const updated = [...prev, newClass];
        const detected = detectAllClashes(updated);
        setClashes(detected);
        setClashingIds(getClashingIds(detected));
        return updated;
      });

      toast.dismiss(loadId);

      if (clashInfo?.hasClash) {
        toast.error(`⚠ Class added — ${clashInfo.clashes.length} clash(es) detected!`, { duration: 5000 });
      } else {
        toast.success('Class added successfully!');
      }

      return { success: true, data: newClass, clashInfo };
    } catch (err) {
      toast.dismiss(loadId);
      const msg = err.response?.data?.message || 'Failed to add class';
      toast.error(msg);
      return { success: false, error: msg };
    }
  }, []);

  // ─── Update a class ────────────────────────────────────────────────────────
  const updateClass = useCallback(async (id, classData) => {
    const loadId = toast.loading('Updating class...');
    try {
      const res = await classAPI.update(id, classData);
      const updated = res.data.data;

      setClasses(prev => {
        const list = prev.map(c => String(c._id) === String(id) ? updated : c);
        const detected = detectAllClashes(list);
        setClashes(detected);
        setClashingIds(getClashingIds(detected));
        return list;
      });

      toast.dismiss(loadId);
      toast.success('Class updated!');
      return { success: true, data: updated };
    } catch (err) {
      toast.dismiss(loadId);
      toast.error(err.response?.data?.message || 'Failed to update class');
      return { success: false };
    }
  }, []);

  // ─── Delete a class ────────────────────────────────────────────────────────
  const deleteClass = useCallback(async (id) => {
    try {
      await classAPI.delete(id);
      setClasses(prev => {
        const list = prev.filter(c => String(c._id) !== String(id));
        const detected = detectAllClashes(list);
        setClashes(detected);
        setClashingIds(getClashingIds(detected));
        return list;
      });
      toast.success('Class deleted');
      return { success: true };
    } catch (err) {
      toast.error('Failed to delete class');
      return { success: false };
    }
  }, []);

  // ─── Delete all classes ────────────────────────────────────────────────────
  const deleteAllClasses = useCallback(async () => {
    try {
      await classAPI.deleteAll();
      setClasses([]);
      setClashes([]);
      setClashingIds(new Set());
      setGraphData(null);
      toast.success('All classes cleared');
    } catch (err) {
      toast.error('Failed to clear classes');
    }
  }, []);

  // ─── Import extracted classes from PDF ────────────────────────────────────
  const importClasses = useCallback(async (classArray) => {
    const loadId = toast.loading(`Importing ${classArray.length} classes...`);
    try {
      await classAPI.bulkCreate(classArray);
      await refreshClasses();
      toast.dismiss(loadId);
      toast.success(`Imported ${classArray.length} classes!`);
    } catch (err) {
      toast.dismiss(loadId);
      toast.error('Import failed');
    }
  }, [refreshClasses]);

  // Initial load
  useEffect(() => {
    refreshClasses();
  }, [refreshClasses]);

  return (
    <TimetableContext.Provider value={{
      classes, clashes, clashingIds, graphData,
      loading, graphLoading, serverOnline,
      refreshClasses, refreshGraph,
      addClass, updateClass, deleteClass, deleteAllClasses, importClasses,
    }}>
      {children}
    </TimetableContext.Provider>
  );
};

export const useTimetable = () => {
  const ctx = useContext(TimetableContext);
  if (!ctx) throw new Error('useTimetable must be used inside TimetableProvider');
  return ctx;
};
