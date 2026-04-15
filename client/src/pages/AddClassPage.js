import React from 'react';
import { Plus } from 'lucide-react';
import AddClassForm from '../components/timetable/AddClassForm';
import ClashList from '../components/timetable/ClashList';

export default function AddClassPage() {
  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
        {/* Form */}
        <div className="md:col-span-3 card p-5">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
              <Plus size={16} className="text-blue-600" />
            </div>
            <h2 className="text-sm font-semibold text-slate-800">Add New Class</h2>
          </div>
          <AddClassForm />
        </div>

        {/* Clash sidebar */}
        <div className="md:col-span-2 card p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Current Clashes</h3>
          <ClashList />
        </div>
      </div>
    </div>
  );
}
