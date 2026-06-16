import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import type { Category } from '@/types';

interface Props {
  category: Category;
  onPress: () => void;
  selected?: boolean;
}

export function CategoryCard({ category, onPress, selected = false }: Props) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      className={`
        mr-3 rounded-[16px] border px-5 py-2.5
        ${selected ? 'border-primary bg-primary' : 'border-border bg-[#F5F8EC]'}
      `}>
      <Text
        className={`
          text-[13px] font-medium
          ${selected ? 'text-white' : 'text-muted'}
        `}>
        {category.name}
      </Text>
    </TouchableOpacity>
  );
}
