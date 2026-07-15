import { registerDecorator, ValidationOptions } from 'class-validator';
import { isCommonPassword, isPasswordShapeValid } from './common-passwords';

/**
 * FR-013 password policy: >=8 chars, >=1 letter, >=1 digit, and not a well-known
 * common password. One decorator so both DTOs (register + invite-register) stay in sync.
 */
export function IsStrongPassword(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      target: object.constructor,
      propertyName,
      options: {
        message:
          'Password must be at least 8 characters and include at least one letter and one digit, and must not be a commonly used password.',
        ...validationOptions,
      },
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          return isPasswordShapeValid(value) && !isCommonPassword(value);
        },
      },
    });
  };
}
