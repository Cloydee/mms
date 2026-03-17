import React from 'react';
import { cn } from '../utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const Card = ({ children, className, ...props }: CardProps) => (
  <div className={cn("bg-[#1E1E1E] border border-[#3C4043] rounded-lg overflow-hidden", className)} {...props}>
    {children}
  </div>
);

export const Button = ({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button 
    className={cn(
      "px-6 py-2 bg-google-blue text-white rounded-md font-medium transition-all hover:bg-[#1A73E8] active:bg-[#174EA6] disabled:opacity-50 disabled:pointer-events-none shadow-sm",
      className
    )} 
    {...props}
  >
    {children}
  </button>
);

export const Input = ({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input 
    className={cn(
      "w-full px-4 py-2 bg-[#202124] border border-[#3C4043] rounded-md focus:outline-none focus:ring-1 focus:ring-google-blue focus:border-google-blue transition-all text-sm text-[#E8EAED] placeholder:text-[#5F6368]",
      className
    )} 
    {...props} 
  />
);

export const Select = ({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select 
    className={cn(
      "w-full px-4 py-2 bg-[#202124] border border-[#3C4043] rounded-md focus:outline-none focus:ring-1 focus:ring-google-blue focus:border-google-blue transition-all text-sm appearance-none text-[#E8EAED]",
      className
    )} 
    {...props}
  >
    {children}
  </select>
);
