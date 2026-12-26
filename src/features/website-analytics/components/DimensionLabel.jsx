import {demoMode} from '../../../demoMode';
import { memo } from 'react';
import { Box, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import ReactCountryFlag from 'react-country-flag';
import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined';
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined';
import TabletMacOutlinedIcon from '@mui/icons-material/TabletMacOutlined';
import DevicesOtherOutlinedIcon from '@mui/icons-material/DevicesOtherOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import NorthEastIcon from '@mui/icons-material/NorthEast';
import GoogleIcon from '@mui/icons-material/Google';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import XIcon from '@mui/icons-material/X';
import YouTubeIcon from '@mui/icons-material/YouTube';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RedditIcon from '@mui/icons-material/Reddit';
import GitHubIcon from '@mui/icons-material/GitHub';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AppleIcon from '@mui/icons-material/Apple';
import AndroidIcon from '@mui/icons-material/Android';
import MicrosoftIcon from '@mui/icons-material/Microsoft';
import { colorForChannel } from '../../marketing-analytics/channelColors';
import { countryCodeOf } from '../places';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import {
  ChatGPTIcon,
  ClaudeIcon,
  CopilotIcon,
  GeminiIcon,
  PerplexityIcon,
  ChromeIcon,
  EdgeIcon,
  FirefoxIcon,
  LinuxIcon,
  OperaIcon,
  SafariIcon,
  SamsungInternetIcon,
} from './BrandIcons';

const DEVICE_ICONS = {
  desktop: ComputerOutlinedIcon,
  mobile: PhoneIphoneOutlinedIcon,
  tablet: TabletMacOutlinedIcon,
};

const REFERRER_ICONS = [
  [/google\./, GoogleIcon, '#4285F4'],
  [/(facebook|fb)\.|^m\.facebook/, FacebookIcon, '#1877F2'],
  [/instagram\./, InstagramIcon, '#E4405F'],
  [/linkedin\.|lnkd\.in/, LinkedInIcon, '#0A66C2'],
  [/(^|\.)(x|twitter|t)\.(com|co)$/, XIcon, 'text.primary'],
  [/youtube\.|youtu\.be/, YouTubeIcon, '#FF0000'],
  [/whatsapp\.|wa\.me/, WhatsAppIcon, '#25D366'],
  [/reddit\./, RedditIcon, '#FF4500'],
  [/github\./, GitHubIcon, 'text.primary'],
  [/bing\./, SearchIcon, '#008373'],
  [/duckduckgo\./, SearchIcon, '#DE5833'],
];

const BROWSER_ICONS = [
  [/edge/, EdgeIcon],
  [/samsung/, SamsungInternetIcon],
  [/opera|opr/, OperaIcon],
  [/firefox/, FirefoxIcon],
  [/chrome|chromium/, ChromeIcon],
  [/safari/, SafariIcon],
];

const AI_ICONS = [
  [/^chatgpt$/, ChatGPTIcon, 'text.primary'],
  [/^perplexity$/, PerplexityIcon],
  [/^claude$/, ClaudeIcon],
  [/^gemini$/, GeminiIcon],
  [/^copilot$/, CopilotIcon],
];

const OS_ICONS = [
  [/^windows/, MicrosoftIcon, '#0078D4'],
  [/^(macos|mac os|ios|ipados)/, AppleIcon, 'text.primary'],
  [/^android/, AndroidIcon, '#3DDC84'],
  [/^(linux|ubuntu|debian|fedora)/, LinuxIcon],
  [/^chrome ?os/, ChromeIcon],
];

const iconSx = { fontSize: 16, color: 'text.secondary', flexShrink: 0 };

const matchIcon = (icons, value, Fallback) => {
  const name = String(value).toLowerCase();
  const match = icons.find(([pattern]) => pattern.test(name));
  if (!match) return <Fallback sx={iconSx} />;
  const [, Icon, color] = match;
  return <Icon sx={{ ...iconSx, ...(color && { color }) }} />;
};

export const CountryFlag = ({ code, size = 16 }) =>
  code ? (
    <ReactCountryFlag
      svg={!demoMode}
      countryCode={code}
      aria-hidden
      style={{ width: size, height: size * 0.75, borderRadius: '4px', flexShrink: 0, filter: 'none' }}
    />
  ) : (
    <PublicOutlinedIcon sx={{ ...iconSx, fontSize: size }} />
  );

const ChannelDot = ({ value }) => {
  const theme = useTheme();
  return (
    <Box
      sx={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        bgcolor: colorForChannel(value, 0, theme),
        flexShrink: 0,
      }}
    />
  );
};

export const DimensionIcon = ({ dimension, value, code }) => {
  if (dimension === 'country') return <CountryFlag code={code || countryCodeOf(value)} />;
  if (dimension === 'region' || dimension === 'city') return <CountryFlag code={code} />;
  if (dimension === 'device') {
    const Icon = DEVICE_ICONS[String(value).toLowerCase()] || DevicesOtherOutlinedIcon;
    return <Icon sx={iconSx} />;
  }
  if (dimension === 'referrer') {
    const host = String(value).toLowerCase();
    const match = REFERRER_ICONS.find(([pattern]) => pattern.test(host));
    if (!match) return <NorthEastIcon sx={iconSx} />;
    const [, Icon, color] = match;
    return <Icon sx={{ ...iconSx, color }} />;
  }
  if (dimension === 'channel') return <ChannelDot value={value} />;
  if (dimension === 'browser') return matchIcon(BROWSER_ICONS, value, PublicOutlinedIcon);
  if (dimension === 'ai_assistant') return matchIcon(AI_ICONS, value, AutoAwesomeOutlinedIcon);
  if (dimension === 'os' || dimension === 'os_version') {
    return matchIcon(OS_ICONS, value, DevicesOtherOutlinedIcon);
  }
  return null;
};

const ExternalLink = ({ href }) => (
  <Box
    component="a"
    className="dimension-link"
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`Open ${href} in a new tab`}
    onClick={event => event.stopPropagation()}
    onKeyDown={event => event.stopPropagation()}
    sx={{
      display: 'inline-flex',
      flexShrink: 0,
      color: 'text.secondary',
      opacity: 0,
      transition: 'opacity 120ms ease',
      '.dimension-row:hover &, .dimension-row:focus-within &, &:focus-visible': { opacity: 1 },
      '&:hover': { color: 'primary.main' },
      '@media (hover: none)': { opacity: 1 },
    }}
  >
    <OpenInNewIcon sx={{ fontSize: 14 }} />
  </Box>
);

const DimensionLabel = ({
  dimension,
  value,
  code,
  variant = 'body2',
  fontWeight,
  showFullValue = true,
  href,
  parents = [],
}) => {
  const text = (
    <Typography
      variant={variant}
      fontWeight={fontWeight}
      noWrap
      sx={{ minWidth: 0, ...(parents.length && { flexShrink: 0, maxWidth: '70%' }) }}
    >
      {value}
    </Typography>
  );
  const fullValue = [...parents, value].join(' › ');
  return (
    <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
      <DimensionIcon dimension={dimension} value={value} code={code} />
      <Stack direction="row" alignItems="center" minWidth={0}>
        {parents.length > 0 && (
          <Typography
            variant={variant}
            color="text.secondary"
            noWrap
            sx={{ minWidth: 0, flexShrink: 1, mr: 0.5 }}
          >
            {parents.join(' › ')} ›
          </Typography>
        )}
        {showFullValue ? (
          <Tooltip title={fullValue} placement="top-start" enterDelay={600}>
            {text}
          </Tooltip>
        ) : (
          text
        )}
      </Stack>
      {href && <ExternalLink href={href} />}
    </Stack>
  );
};

export default memo(DimensionLabel);
