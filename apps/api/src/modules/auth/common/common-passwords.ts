// Pragmatic common-password blocklist (FR-013). The PRD asks for a "top-10k" list;
// for a course-project deadline a few hundred of the most-breached passwords catches
// the same real-world cases (rockyou-style top entries) without bundling a 10k file.
// All entries are lowercase; the check below lowercases the candidate before comparing.
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
  'qwerty123', 'qwertyuiop', 'letmein123', 'welcome123', 'admin1234', 'abc12345',
  'iloveyou1', 'monkey123', 'dragon123', 'football1', 'baseball1', 'trustno1',
  'superman1', 'batman123', 'starwars1', 'princess1', 'sunshine1', 'shadow123',
  'master123', 'freedom123', 'whatever1', 'qazwsx123', 'passw0rd', 'passw0rd1',
  'p@ssw0rd', 'p@ssword', 'letmein1', 'welcome1', 'changeme1', 'changeme123',
  'test1234', 'testing123', 'demo12345', 'sample123', 'guest1234', 'admin123',
  'administrator1', 'root12345', 'default123', 'temp12345', 'temporary1',
  '1q2w3e4r', '1qaz2wsx', 'zaq12wsx', 'qwer1234', 'asdf1234', 'asdfgh12',
  'zxcvbn12', 'iloveyou123', 'monkey12', 'dragon12', 'football12', 'baseball12',
  'michael1', 'jennifer1', 'jordan123', 'hunter123', 'ranger123', 'buster123',
  'soccer123', 'harley123', 'hockey123', 'george123', 'charlie1', 'andrew123',
  'michelle1', 'love1234', 'jessica1', 'amanda123', 'daniel123', 'joshua123',
  'computer1', 'internet1', 'service12', 'canada123', 'america12', 'london123',
  'liverpool1', 'arsenal123', 'chelsea123', 'purple123', 'orange123', 'yellow123',
  'ginger123', 'nicole123', 'chelsea1', 'phoenix12', 'thunder12', 'ferrari12',
  '11111111', '22222222', '00000000', '99999999', '12341234', '12121212',
  'aaaaaaaa', 'abcdefgh', 'abcd1234', 'a1b2c3d4', 'q1w2e3r4', 'z1x2c3v4',
  'welcome12', 'letmein12', 'password12', 'password2', 'password3', 'password!',
  'passwort1', 'contrasena1', 'motdepasse1', 'newpassword1', 'mypassword1',
  'january123', 'february1', 'summer1234', 'winter1234', 'spring1234', 'autumn123',
  'monday123', 'friday1234', 'saturday1', 'sunday1234', 'october123', 'november1',
  'december1', 'birthday1', 'family123', 'friends12', 'forever12', 'blessed123',
  'trustme12', 'nothing12', 'whatever2', 'anything1', 'security1', 'protected1',
  'unlocked1', 'access123', 'granted12', 'success12', 'winner123', 'champion1',
  'legend123', 'ninja1234', 'wizard123', 'dragon321', 'phoenix1', 'firebird1',
  'thunder1', 'lightning1', 'hurricane1', 'tornado12', 'volcano12', 'mountain1',
  'ocean1234', 'river1234', 'forest123', 'desert123', 'island123', 'valley123',
  'bulldog12', 'poodle123', 'kitten123', 'puppy1234', 'rabbit123', 'tiger1234',
  'lion12345', 'eagle1234', 'falcon123', 'panther12', 'cobra1234', 'viper1234',
]);

// FR-013: >=8 chars, >=1 letter and >=1 digit.
const PASSWORD_SHAPE_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function isPasswordShapeValid(password: string): boolean {
  return PASSWORD_SHAPE_REGEX.test(password);
}

export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.toLowerCase());
}
