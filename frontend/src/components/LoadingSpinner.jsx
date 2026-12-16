import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...', fullHeight = false }) => {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${fullHeight ? 'min-h-[55vh]' : 'py-12'}`}>
      <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
