// Country and currency data for the currency converter
// Based on ISO 3166-1 and ISO 4217 standards

export interface CountryCurrency {
  code: string // ISO 3166-1 alpha-2
  name: string
  flag: string
  currencyCode: string // ISO 4217
  currencyName: string
  currencySymbol: string
}

// Convert country code to flag emoji
export function countryCodeToFlag(code: string): string {
  const codePoints = code
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0))
  return String.fromCodePoint(...codePoints)
}

// Comprehensive list of countries and territories with their currencies
export const COUNTRIES: CountryCurrency[] = [
  { code: 'AF', name: 'Afghanistan', flag: '🇦🇫', currencyCode: 'AFN', currencyName: 'Afghan Afghani', currencySymbol: '؋' },
  { code: 'AL', name: 'Albania', flag: '🇦🇱', currencyCode: 'ALL', currencyName: 'Albanian Lek', currencySymbol: 'L' },
  { code: 'DZ', name: 'Algeria', flag: '🇩🇿', currencyCode: 'DZD', currencyName: 'Algerian Dinar', currencySymbol: 'د.ج' },
  { code: 'AD', name: 'Andorra', flag: '🇦🇩', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'AO', name: 'Angola', flag: '🇦🇴', currencyCode: 'AOA', currencyName: 'Angolan Kwanza', currencySymbol: 'Kz' },
  { code: 'AI', name: 'Anguilla', flag: '🇦🇮', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'AG', name: 'Antigua and Barbuda', flag: '🇦🇬', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', currencyCode: 'ARS', currencyName: 'Argentine Peso', currencySymbol: '$' },
  { code: 'AM', name: 'Armenia', flag: '🇦🇲', currencyCode: 'AMD', currencyName: 'Armenian Dram', currencySymbol: '֏' },
  { code: 'AW', name: 'Aruba', flag: '🇦🇼', currencyCode: 'AWG', currencyName: 'Aruban Florin', currencySymbol: 'ƒ' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', currencyCode: 'AUD', currencyName: 'Australian Dollar', currencySymbol: '$' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'AZ', name: 'Azerbaijan', flag: '🇦🇿', currencyCode: 'AZN', currencyName: 'Azerbaijani Manat', currencySymbol: '₼' },
  { code: 'BS', name: 'Bahamas', flag: '🇧🇸', currencyCode: 'BSD', currencyName: 'Bahamian Dollar', currencySymbol: '$' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭', currencyCode: 'BHD', currencyName: 'Bahraini Dinar', currencySymbol: '.د.ب' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', currencyCode: 'BDT', currencyName: 'Bangladeshi Taka', currencySymbol: '৳' },
  { code: 'BB', name: 'Barbados', flag: '🇧🇧', currencyCode: 'BBD', currencyName: 'Barbadian Dollar', currencySymbol: '$' },
  { code: 'BY', name: 'Belarus', flag: '🇧🇾', currencyCode: 'BYN', currencyName: 'Belarusian Ruble', currencySymbol: 'Br' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'BZ', name: 'Belize', flag: '🇧🇿', currencyCode: 'BZD', currencyName: 'Belize Dollar', currencySymbol: '$' },
  { code: 'BJ', name: 'Benin', flag: '🇧🇯', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'BM', name: 'Bermuda', flag: '🇧🇲', currencyCode: 'BMD', currencyName: 'Bermudian Dollar', currencySymbol: '$' },
  { code: 'BT', name: 'Bhutan', flag: '🇧🇹', currencyCode: 'BTN', currencyName: 'Bhutanese Ngultrum', currencySymbol: 'Nu.' },
  { code: 'BO', name: 'Bolivia', flag: '🇧🇴', currencyCode: 'BOB', currencyName: 'Bolivian Boliviano', currencySymbol: 'Bs.' },
  { code: 'BA', name: 'Bosnia and Herzegovina', flag: '🇧🇦', currencyCode: 'BAM', currencyName: 'Bosnia-Herzegovina Convertible Mark', currencySymbol: 'KM' },
  { code: 'BW', name: 'Botswana', flag: '🇧🇼', currencyCode: 'BWP', currencyName: 'Botswana Pula', currencySymbol: 'P' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', currencyCode: 'BRL', currencyName: 'Brazilian Real', currencySymbol: 'R$' },
  { code: 'BN', name: 'Brunei', flag: '🇧🇳', currencyCode: 'BND', currencyName: 'Brunei Dollar', currencySymbol: '$' },
  { code: 'BG', name: 'Bulgaria', flag: '🇧🇬', currencyCode: 'BGN', currencyName: 'Bulgarian Lev', currencySymbol: 'лв' },
  { code: 'BF', name: 'Burkina Faso', flag: '🇧🇫', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'BI', name: 'Burundi', flag: '🇧🇮', currencyCode: 'BIF', currencyName: 'Burundian Franc', currencySymbol: 'Fr' },
  { code: 'KH', name: 'Cambodia', flag: '🇰🇭', currencyCode: 'KHR', currencyName: 'Cambodian Riel', currencySymbol: '៛' },
  { code: 'CM', name: 'Cameroon', flag: '🇨🇲', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', currencyCode: 'CAD', currencyName: 'Canadian Dollar', currencySymbol: '$' },
  { code: 'CV', name: 'Cape Verde', flag: '🇨🇻', currencyCode: 'CVE', currencyName: 'Cape Verdean Escudo', currencySymbol: '$' },
  { code: 'KY', name: 'Cayman Islands', flag: '🇰🇾', currencyCode: 'KYD', currencyName: 'Cayman Islands Dollar', currencySymbol: '$' },
  { code: 'CF', name: 'Central African Republic', flag: '🇨🇫', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'TD', name: 'Chad', flag: '🇹🇩', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', currencyCode: 'CLP', currencyName: 'Chilean Peso', currencySymbol: '$' },
  { code: 'CN', name: 'China', flag: '🇨🇳', currencyCode: 'CNY', currencyName: 'Chinese Yuan', currencySymbol: '¥' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴', currencyCode: 'COP', currencyName: 'Colombian Peso', currencySymbol: '$' },
  { code: 'KM', name: 'Comoros', flag: '🇰🇲', currencyCode: 'KMF', currencyName: 'Comorian Franc', currencySymbol: 'Fr' },
  { code: 'CG', name: 'Congo', flag: '🇨🇬', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'CD', name: 'Congo (DRC)', flag: '🇨🇩', currencyCode: 'CDF', currencyName: 'Congolese Franc', currencySymbol: 'Fr' },
  { code: 'CR', name: 'Costa Rica', flag: '🇨🇷', currencyCode: 'CRC', currencyName: 'Costa Rican Colón', currencySymbol: '₡' },
  { code: 'CI', name: "Côte d'Ivoire", flag: '🇨🇮', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'HR', name: 'Croatia', flag: '🇭🇷', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'CU', name: 'Cuba', flag: '🇨🇺', currencyCode: 'CUP', currencyName: 'Cuban Peso', currencySymbol: '$' },
  { code: 'CY', name: 'Cyprus', flag: '🇨🇾', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'CZ', name: 'Czechia', flag: '🇨🇿', currencyCode: 'CZK', currencyName: 'Czech Koruna', currencySymbol: 'Kč' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰', currencyCode: 'DKK', currencyName: 'Danish Krone', currencySymbol: 'kr' },
  { code: 'DJ', name: 'Djibouti', flag: '🇩🇯', currencyCode: 'DJF', currencyName: 'Djiboutian Franc', currencySymbol: 'Fr' },
  { code: 'DM', name: 'Dominica', flag: '🇩🇲', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'DO', name: 'Dominican Republic', flag: '🇩🇴', currencyCode: 'DOP', currencyName: 'Dominican Peso', currencySymbol: 'RD$' },
  { code: 'EC', name: 'Ecuador', flag: '🇪🇨', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬', currencyCode: 'EGP', currencyName: 'Egyptian Pound', currencySymbol: '£' },
  { code: 'SV', name: 'El Salvador', flag: '🇸🇻', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'GQ', name: 'Equatorial Guinea', flag: '🇬🇶', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'ER', name: 'Eritrea', flag: '🇪🇷', currencyCode: 'ERN', currencyName: 'Eritrean Nakfa', currencySymbol: 'Nfk' },
  { code: 'EE', name: 'Estonia', flag: '🇪🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'SZ', name: 'Eswatini', flag: '🇸🇿', currencyCode: 'SZL', currencyName: 'Swazi Lilangeni', currencySymbol: 'E' },
  { code: 'ET', name: 'Ethiopia', flag: '🇪🇹', currencyCode: 'ETB', currencyName: 'Ethiopian Birr', currencySymbol: 'Br' },
  { code: 'FK', name: 'Falkland Islands', flag: '🇫🇰', currencyCode: 'FKP', currencyName: 'Falkland Islands Pound', currencySymbol: '£' },
  { code: 'FO', name: 'Faroe Islands', flag: '🇫🇴', currencyCode: 'DKK', currencyName: 'Danish Krone', currencySymbol: 'kr' },
  { code: 'FJ', name: 'Fiji', flag: '🇫🇯', currencyCode: 'FJD', currencyName: 'Fijian Dollar', currencySymbol: '$' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'FR', name: 'France', flag: '🇫🇷', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'GF', name: 'French Guiana', flag: '🇬🇫', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'PF', name: 'French Polynesia', flag: '🇵🇫', currencyCode: 'XPF', currencyName: 'CFP Franc', currencySymbol: 'Fr' },
  { code: 'GA', name: 'Gabon', flag: '🇬🇦', currencyCode: 'XAF', currencyName: 'Central African CFA Franc', currencySymbol: 'Fr' },
  { code: 'GM', name: 'Gambia', flag: '🇬🇲', currencyCode: 'GMD', currencyName: 'Gambian Dalasi', currencySymbol: 'D' },
  { code: 'GE', name: 'Georgia', flag: '🇬🇪', currencyCode: 'GEL', currencyName: 'Georgian Lari', currencySymbol: '₾' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭', currencyCode: 'GHS', currencyName: 'Ghanaian Cedi', currencySymbol: '₵' },
  { code: 'GI', name: 'Gibraltar', flag: '🇬🇮', currencyCode: 'GIP', currencyName: 'Gibraltar Pound', currencySymbol: '£' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'GL', name: 'Greenland', flag: '🇬🇱', currencyCode: 'DKK', currencyName: 'Danish Krone', currencySymbol: 'kr' },
  { code: 'GD', name: 'Grenada', flag: '🇬🇩', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'GP', name: 'Guadeloupe', flag: '🇬🇵', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'GU', name: 'Guam', flag: '🇬🇺', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'GT', name: 'Guatemala', flag: '🇬🇹', currencyCode: 'GTQ', currencyName: 'Guatemalan Quetzal', currencySymbol: 'Q' },
  { code: 'GG', name: 'Guernsey', flag: '🇬🇬', currencyCode: 'GBP', currencyName: 'Pound Sterling', currencySymbol: '£' },
  { code: 'GN', name: 'Guinea', flag: '🇬🇳', currencyCode: 'GNF', currencyName: 'Guinean Franc', currencySymbol: 'Fr' },
  { code: 'GW', name: 'Guinea-Bissau', flag: '🇬🇼', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'GY', name: 'Guyana', flag: '🇬🇾', currencyCode: 'GYD', currencyName: 'Guyanese Dollar', currencySymbol: '$' },
  { code: 'HT', name: 'Haiti', flag: '🇭🇹', currencyCode: 'HTG', currencyName: 'Haitian Gourde', currencySymbol: 'G' },
  { code: 'HN', name: 'Honduras', flag: '🇭🇳', currencyCode: 'HNL', currencyName: 'Honduran Lempira', currencySymbol: 'L' },
  { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', currencyCode: 'HKD', currencyName: 'Hong Kong Dollar', currencySymbol: '$' },
  { code: 'HU', name: 'Hungary', flag: '🇭🇺', currencyCode: 'HUF', currencyName: 'Hungarian Forint', currencySymbol: 'Ft' },
  { code: 'IS', name: 'Iceland', flag: '🇮🇸', currencyCode: 'ISK', currencyName: 'Icelandic Króna', currencySymbol: 'kr' },
  { code: 'IN', name: 'India', flag: '🇮🇳', currencyCode: 'INR', currencyName: 'Indian Rupee', currencySymbol: '₹' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩', currencyCode: 'IDR', currencyName: 'Indonesian Rupiah', currencySymbol: 'Rp' },
  { code: 'IR', name: 'Iran', flag: '🇮🇷', currencyCode: 'IRR', currencyName: 'Iranian Rial', currencySymbol: '﷼' },
  { code: 'IQ', name: 'Iraq', flag: '🇮🇶', currencyCode: 'IQD', currencyName: 'Iraqi Dinar', currencySymbol: 'ع.د' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'IM', name: 'Isle of Man', flag: '🇮🇲', currencyCode: 'GBP', currencyName: 'Pound Sterling', currencySymbol: '£' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱', currencyCode: 'ILS', currencyName: 'Israeli New Shekel', currencySymbol: '₪' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'JM', name: 'Jamaica', flag: '🇯🇲', currencyCode: 'JMD', currencyName: 'Jamaican Dollar', currencySymbol: '$' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', currencyCode: 'JPY', currencyName: 'Japanese Yen', currencySymbol: '¥' },
  { code: 'JE', name: 'Jersey', flag: '🇯🇪', currencyCode: 'GBP', currencyName: 'Pound Sterling', currencySymbol: '£' },
  { code: 'JO', name: 'Jordan', flag: '🇯🇴', currencyCode: 'JOD', currencyName: 'Jordanian Dinar', currencySymbol: 'د.ا' },
  { code: 'KZ', name: 'Kazakhstan', flag: '🇰🇿', currencyCode: 'KZT', currencyName: 'Kazakhstani Tenge', currencySymbol: '₸' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪', currencyCode: 'KES', currencyName: 'Kenyan Shilling', currencySymbol: 'Sh' },
  { code: 'KI', name: 'Kiribati', flag: '🇰🇮', currencyCode: 'AUD', currencyName: 'Australian Dollar', currencySymbol: '$' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼', currencyCode: 'KWD', currencyName: 'Kuwaiti Dinar', currencySymbol: 'د.ك' },
  { code: 'KG', name: 'Kyrgyzstan', flag: '🇰🇬', currencyCode: 'KGS', currencyName: 'Kyrgyzstani Som', currencySymbol: 'с' },
  { code: 'LA', name: 'Laos', flag: '🇱🇦', currencyCode: 'LAK', currencyName: 'Lao Kip', currencySymbol: '₭' },
  { code: 'LV', name: 'Latvia', flag: '🇱🇻', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'LB', name: 'Lebanon', flag: '🇱🇧', currencyCode: 'LBP', currencyName: 'Lebanese Pound', currencySymbol: 'ل.ل' },
  { code: 'LS', name: 'Lesotho', flag: '🇱🇸', currencyCode: 'LSL', currencyName: 'Lesotho Loti', currencySymbol: 'L' },
  { code: 'LR', name: 'Liberia', flag: '🇱🇷', currencyCode: 'LRD', currencyName: 'Liberian Dollar', currencySymbol: '$' },
  { code: 'LY', name: 'Libya', flag: '🇱🇾', currencyCode: 'LYD', currencyName: 'Libyan Dinar', currencySymbol: 'ل.د' },
  { code: 'LI', name: 'Liechtenstein', flag: '🇱🇮', currencyCode: 'CHF', currencyName: 'Swiss Franc', currencySymbol: 'Fr' },
  { code: 'LT', name: 'Lithuania', flag: '🇱🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'LU', name: 'Luxembourg', flag: '🇱🇺', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MO', name: 'Macau', flag: '🇲🇴', currencyCode: 'MOP', currencyName: 'Macanese Pataca', currencySymbol: 'P' },
  { code: 'MG', name: 'Madagascar', flag: '🇲🇬', currencyCode: 'MGA', currencyName: 'Malagasy Ariary', currencySymbol: 'Ar' },
  { code: 'MW', name: 'Malawi', flag: '🇲🇼', currencyCode: 'MWK', currencyName: 'Malawian Kwacha', currencySymbol: 'MK' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', currencyCode: 'MYR', currencyName: 'Malaysian Ringgit', currencySymbol: 'RM' },
  { code: 'MV', name: 'Maldives', flag: '🇲🇻', currencyCode: 'MVR', currencyName: 'Maldivian Rufiyaa', currencySymbol: 'Rf' },
  { code: 'ML', name: 'Mali', flag: '🇲🇱', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'MT', name: 'Malta', flag: '🇲🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MH', name: 'Marshall Islands', flag: '🇲🇭', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'MQ', name: 'Martinique', flag: '🇲🇶', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MR', name: 'Mauritania', flag: '🇲🇷', currencyCode: 'MRU', currencyName: 'Mauritanian Ouguiya', currencySymbol: 'UM' },
  { code: 'MU', name: 'Mauritius', flag: '🇲🇺', currencyCode: 'MUR', currencyName: 'Mauritian Rupee', currencySymbol: '₨' },
  { code: 'YT', name: 'Mayotte', flag: '🇾🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', currencyCode: 'MXN', currencyName: 'Mexican Peso', currencySymbol: '$' },
  { code: 'FM', name: 'Micronesia', flag: '🇫🇲', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'MD', name: 'Moldova', flag: '🇲🇩', currencyCode: 'MDL', currencyName: 'Moldovan Leu', currencySymbol: 'L' },
  { code: 'MC', name: 'Monaco', flag: '🇲🇨', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MN', name: 'Mongolia', flag: '🇲🇳', currencyCode: 'MNT', currencyName: 'Mongolian Tögrög', currencySymbol: '₮' },
  { code: 'ME', name: 'Montenegro', flag: '🇲🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'MS', name: 'Montserrat', flag: '🇲🇸', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'MA', name: 'Morocco', flag: '🇲🇦', currencyCode: 'MAD', currencyName: 'Moroccan Dirham', currencySymbol: 'د.م.' },
  { code: 'MZ', name: 'Mozambique', flag: '🇲🇿', currencyCode: 'MZN', currencyName: 'Mozambican Metical', currencySymbol: 'MT' },
  { code: 'MM', name: 'Myanmar', flag: '🇲🇲', currencyCode: 'MMK', currencyName: 'Myanmar Kyat', currencySymbol: 'K' },
  { code: 'NA', name: 'Namibia', flag: '🇳🇦', currencyCode: 'NAD', currencyName: 'Namibian Dollar', currencySymbol: '$' },
  { code: 'NR', name: 'Nauru', flag: '🇳🇷', currencyCode: 'AUD', currencyName: 'Australian Dollar', currencySymbol: '$' },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵', currencyCode: 'NPR', currencyName: 'Nepalese Rupee', currencySymbol: '₨' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'NC', name: 'New Caledonia', flag: '🇳🇨', currencyCode: 'XPF', currencyName: 'CFP Franc', currencySymbol: 'Fr' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', currencyCode: 'NZD', currencyName: 'New Zealand Dollar', currencySymbol: '$' },
  { code: 'NI', name: 'Nicaragua', flag: '🇳🇮', currencyCode: 'NIO', currencyName: 'Nicaraguan Córdoba', currencySymbol: 'C$' },
  { code: 'NE', name: 'Niger', flag: '🇳🇪', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬', currencyCode: 'NGN', currencyName: 'Nigerian Naira', currencySymbol: '₦' },
  { code: 'NU', name: 'Niue', flag: '🇳🇺', currencyCode: 'NZD', currencyName: 'New Zealand Dollar', currencySymbol: '$' },
  { code: 'NF', name: 'Norfolk Island', flag: '🇳🇫', currencyCode: 'AUD', currencyName: 'Australian Dollar', currencySymbol: '$' },
  { code: 'KP', name: 'North Korea', flag: '🇰🇵', currencyCode: 'KPW', currencyName: 'North Korean Won', currencySymbol: '₩' },
  { code: 'MK', name: 'North Macedonia', flag: '🇲🇰', currencyCode: 'MKD', currencyName: 'Macedonian Denar', currencySymbol: 'ден' },
  { code: 'MP', name: 'Northern Mariana Islands', flag: '🇲🇵', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴', currencyCode: 'NOK', currencyName: 'Norwegian Krone', currencySymbol: 'kr' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲', currencyCode: 'OMR', currencyName: 'Omani Rial', currencySymbol: 'ر.ع.' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', currencyCode: 'PKR', currencyName: 'Pakistani Rupee', currencySymbol: '₨' },
  { code: 'PW', name: 'Palau', flag: '🇵🇼', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'PS', name: 'Palestine', flag: '🇵🇸', currencyCode: 'ILS', currencyName: 'Israeli New Shekel', currencySymbol: '₪' },
  { code: 'PA', name: 'Panama', flag: '🇵🇦', currencyCode: 'PAB', currencyName: 'Panamanian Balboa', currencySymbol: 'B/.' },
  { code: 'PG', name: 'Papua New Guinea', flag: '🇵🇬', currencyCode: 'PGK', currencyName: 'Papua New Guinean Kina', currencySymbol: 'K' },
  { code: 'PY', name: 'Paraguay', flag: '🇵🇾', currencyCode: 'PYG', currencyName: 'Paraguayan Guaraní', currencySymbol: '₲' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪', currencyCode: 'PEN', currencyName: 'Peruvian Sol', currencySymbol: 'S/' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭', currencyCode: 'PHP', currencyName: 'Philippine Peso', currencySymbol: '₱' },
  { code: 'PN', name: 'Pitcairn Islands', flag: '🇵🇳', currencyCode: 'NZD', currencyName: 'New Zealand Dollar', currencySymbol: '$' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱', currencyCode: 'PLN', currencyName: 'Polish Zloty', currencySymbol: 'zł' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'PR', name: 'Puerto Rico', flag: '🇵🇷', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦', currencyCode: 'QAR', currencyName: 'Qatari Rial', currencySymbol: 'ر.ق' },
  { code: 'RE', name: 'Réunion', flag: '🇷🇪', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'RO', name: 'Romania', flag: '🇷🇴', currencyCode: 'RON', currencyName: 'Romanian Leu', currencySymbol: 'lei' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', currencyCode: 'RUB', currencyName: 'Russian Ruble', currencySymbol: '₽' },
  { code: 'RW', name: 'Rwanda', flag: '🇷🇼', currencyCode: 'RWF', currencyName: 'Rwandan Franc', currencySymbol: 'Fr' },
  { code: 'BL', name: 'Saint Barthélemy', flag: '🇧🇱', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'SH', name: 'Saint Helena', flag: '🇸🇭', currencyCode: 'SHP', currencyName: 'Saint Helena Pound', currencySymbol: '£' },
  { code: 'KN', name: 'Saint Kitts and Nevis', flag: '🇰🇳', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'LC', name: 'Saint Lucia', flag: '🇱🇨', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'MF', name: 'Saint Martin', flag: '🇲🇫', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'PM', name: 'Saint Pierre and Miquelon', flag: '🇵🇲', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', flag: '🇻🇨', currencyCode: 'XCD', currencyName: 'East Caribbean Dollar', currencySymbol: '$' },
  { code: 'WS', name: 'Samoa', flag: '🇼🇸', currencyCode: 'WST', currencyName: 'Samoan Tālā', currencySymbol: 'T' },
  { code: 'SM', name: 'San Marino', flag: '🇸🇲', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'ST', name: 'São Tomé and Príncipe', flag: '🇸🇹', currencyCode: 'STN', currencyName: 'São Tomé and Príncipe Dobra', currencySymbol: 'Db' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', currencyCode: 'SAR', currencyName: 'Saudi Riyal', currencySymbol: 'ر.س' },
  { code: 'SN', name: 'Senegal', flag: '🇸🇳', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'RS', name: 'Serbia', flag: '🇷🇸', currencyCode: 'RSD', currencyName: 'Serbian Dinar', currencySymbol: 'дин' },
  { code: 'SC', name: 'Seychelles', flag: '🇸🇨', currencyCode: 'SCR', currencyName: 'Seychellois Rupee', currencySymbol: '₨' },
  { code: 'SL', name: 'Sierra Leone', flag: '🇸🇱', currencyCode: 'SLE', currencyName: 'Sierra Leonean Leone', currencySymbol: 'Le' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', currencyCode: 'SGD', currencyName: 'Singapore Dollar', currencySymbol: '$' },
  { code: 'SK', name: 'Slovakia', flag: '🇸🇰', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'SI', name: 'Slovenia', flag: '🇸🇮', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'SB', name: 'Solomon Islands', flag: '🇸🇧', currencyCode: 'SBD', currencyName: 'Solomon Islands Dollar', currencySymbol: '$' },
  { code: 'SO', name: 'Somalia', flag: '🇸🇴', currencyCode: 'SOS', currencyName: 'Somali Shilling', currencySymbol: 'Sh' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', currencyCode: 'ZAR', currencyName: 'South African Rand', currencySymbol: 'R' },
  { code: 'GS', name: 'South Georgia and the South Sandwich Islands', flag: '🇬🇸', currencyCode: 'GBP', currencyName: 'Pound Sterling', currencySymbol: '£' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', currencyCode: 'KRW', currencyName: 'Korean Won', currencySymbol: '₩' },
  { code: 'SS', name: 'South Sudan', flag: '🇸🇸', currencyCode: 'SSP', currencyName: 'South Sudanese Pound', currencySymbol: '£' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', currencyCode: 'LKR', currencyName: 'Sri Lankan Rupee', currencySymbol: 'Rs' },
  { code: 'SD', name: 'Sudan', flag: '🇸🇩', currencyCode: 'SDG', currencyName: 'Sudanese Pound', currencySymbol: 'ج.س.' },
  { code: 'SR', name: 'Suriname', flag: '🇸🇷', currencyCode: 'SRD', currencyName: 'Surinamese Dollar', currencySymbol: '$' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪', currencyCode: 'SEK', currencyName: 'Swedish Krona', currencySymbol: 'kr' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭', currencyCode: 'CHF', currencyName: 'Swiss Franc', currencySymbol: 'Fr' },
  { code: 'SY', name: 'Syria', flag: '🇸🇾', currencyCode: 'SYP', currencyName: 'Syrian Pound', currencySymbol: '£' },
  { code: 'TW', name: 'Taiwan', flag: '🇹🇼', currencyCode: 'TWD', currencyName: 'New Taiwan Dollar', currencySymbol: 'NT$' },
  { code: 'TJ', name: 'Tajikistan', flag: '🇹🇯', currencyCode: 'TJS', currencyName: 'Tajikistani Somoni', currencySymbol: 'SM' },
  { code: 'TZ', name: 'Tanzania', flag: '🇹🇿', currencyCode: 'TZS', currencyName: 'Tanzanian Shilling', currencySymbol: 'Sh' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭', currencyCode: 'THB', currencyName: 'Thai Baht', currencySymbol: '฿' },
  { code: 'TL', name: 'Timor-Leste', flag: '🇹🇱', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'TG', name: 'Togo', flag: '🇹🇬', currencyCode: 'XOF', currencyName: 'West African CFA Franc', currencySymbol: 'Fr' },
  { code: 'TK', name: 'Tokelau', flag: '🇹🇰', currencyCode: 'NZD', currencyName: 'New Zealand Dollar', currencySymbol: '$' },
  { code: 'TO', name: 'Tonga', flag: '🇹🇴', currencyCode: 'TOP', currencyName: 'Tongan Paʻanga', currencySymbol: 'T$' },
  { code: 'TT', name: 'Trinidad and Tobago', flag: '🇹🇹', currencyCode: 'TTD', currencyName: 'Trinidad and Tobago Dollar', currencySymbol: '$' },
  { code: 'TN', name: 'Tunisia', flag: '🇹🇳', currencyCode: 'TND', currencyName: 'Tunisian Dinar', currencySymbol: 'د.ت' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', currencyCode: 'TRY', currencyName: 'Turkish Lira', currencySymbol: '₺' },
  { code: 'TM', name: 'Turkmenistan', flag: '🇹🇲', currencyCode: 'TMT', currencyName: 'Turkmenistani Manat', currencySymbol: 'm' },
  { code: 'TC', name: 'Turks and Caicos Islands', flag: '🇹🇨', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'TV', name: 'Tuvalu', flag: '🇹🇻', currencyCode: 'AUD', currencyName: 'Australian Dollar', currencySymbol: '$' },
  { code: 'UG', name: 'Uganda', flag: '🇺🇬', currencyCode: 'UGX', currencyName: 'Ugandan Shilling', currencySymbol: 'Sh' },
  { code: 'UA', name: 'Ukraine', flag: '🇺🇦', currencyCode: 'UAH', currencyName: 'Ukrainian Hryvnia', currencySymbol: '₴' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', currencyCode: 'AED', currencyName: 'UAE Dirham', currencySymbol: 'د.إ' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currencyCode: 'GBP', currencyName: 'Pound Sterling', currencySymbol: '£' },
  { code: 'US', name: 'United States', flag: '🇺🇸', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'UY', name: 'Uruguay', flag: '🇺🇾', currencyCode: 'UYU', currencyName: 'Uruguayan Peso', currencySymbol: '$' },
  { code: 'UZ', name: 'Uzbekistan', flag: '🇺🇿', currencyCode: 'UZS', currencyName: 'Uzbekistani Som', currencySymbol: 'сўм' },
  { code: 'VU', name: 'Vanuatu', flag: '🇻🇺', currencyCode: 'VUV', currencyName: 'Vanuatu Vatu', currencySymbol: 'Vt' },
  { code: 'VA', name: 'Vatican City', flag: '🇻🇦', currencyCode: 'EUR', currencyName: 'Euro', currencySymbol: '€' },
  { code: 'VE', name: 'Venezuela', flag: '🇻🇪', currencyCode: 'VES', currencyName: 'Venezuelan Bolívar', currencySymbol: 'Bs' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳', currencyCode: 'VND', currencyName: 'Vietnamese Dong', currencySymbol: '₫' },
  { code: 'VG', name: 'British Virgin Islands', flag: '🇻🇬', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'VI', name: 'U.S. Virgin Islands', flag: '🇻🇮', currencyCode: 'USD', currencyName: 'US Dollar', currencySymbol: '$' },
  { code: 'WF', name: 'Wallis and Futuna', flag: '🇼🇫', currencyCode: 'XPF', currencyName: 'CFP Franc', currencySymbol: 'Fr' },
  { code: 'EH', name: 'Western Sahara', flag: '🇪🇭', currencyCode: 'MAD', currencyName: 'Moroccan Dirham', currencySymbol: 'د.م.' },
  { code: 'YE', name: 'Yemen', flag: '🇾🇪', currencyCode: 'YER', currencyName: 'Yemeni Rial', currencySymbol: '﷼' },
  { code: 'ZM', name: 'Zambia', flag: '🇿🇲', currencyCode: 'ZMW', currencyName: 'Zambian Kwacha', currencySymbol: 'ZK' },
  { code: 'ZW', name: 'Zimbabwe', flag: '🇿🇼', currencyCode: 'ZWD', currencyName: 'Zimbabwean Dollar', currencySymbol: '$' },
]

// Sort countries alphabetically by name
export const SORTED_COUNTRIES = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name))

// Get unique currencies from the country list
export const CURRENCIES = Array.from(
  new Set(COUNTRIES.map((c) => c.currencyCode))
).sort()

// Get currency info by code
export function getCurrencyInfo(code: string): { code: string; name: string; symbol: string } | null {
  const country = COUNTRIES.find((c) => c.currencyCode === code)
  if (!country) return null
  return { code: country.currencyCode, name: country.currencyName, symbol: country.currencySymbol }
}

// Get countries by currency
export function getCountriesByCurrency(currencyCode: string): CountryCurrency[] {
  return COUNTRIES.filter((c) => c.currencyCode === currencyCode)
}

// Get default country (India)
export const DEFAULT_COUNTRY = COUNTRIES.find((c) => c.code === 'IN')!

// Get countries that share a currency
export function getCurrencyCountries(): Map<string, CountryCurrency[]> {
  const map = new Map<string, CountryCurrency[]>()
  for (const country of COUNTRIES) {
    const existing = map.get(country.currencyCode) || []
    existing.push(country)
    map.set(country.currencyCode, existing)
  }
  return map
}