import { Eye, EyeOff } from 'lucide-react-native';
import type React from 'react';
import type { TextInputInstance } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputSlot } from '@/components/ui/input';

type PasswordInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  isVisible: boolean;
  onToggleVisibility: () => void;
  inputRef?: React.Ref<TextInputInstance>;
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  onSubmitEditing?: () => void;
};

export function PasswordInput({
  value,
  onChangeText,
  onBlur,
  placeholder,
  isVisible,
  onToggleVisibility,
  inputRef,
  returnKeyType,
  onSubmitEditing,
}: PasswordInputProps) {
  return (
    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
      <InputField
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        placeholder={placeholder}
        secureTextEntry={!isVisible}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        className="placeholder:text-typography-400"
      />
      <InputSlot onPress={onToggleVisibility} className="pr-3">
        <Icon as={isVisible ? EyeOff : Eye} size="sm" className="text-typography-400" />
      </InputSlot>
    </Input>
  );
}
