"use client";

import React from 'react';

interface MessageProps {
  text: string;
  role: 'user' | 'ai';
}

export const Message: React.FC<MessageProps> = ({ text, role }) => {
  return (
    <div className={`chat-bubble ${role} flex flex-col`}>
      <span className="text-xs opacity-50 mb-1">{role === 'user' ? 'Bạn' : 'AI Assistant'}</span>
      <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{text}</p>
    </div>
  );
};
