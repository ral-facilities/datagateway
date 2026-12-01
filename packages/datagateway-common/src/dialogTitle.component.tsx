import CloseIcon from '@mui/icons-material/Close';
import {
  IconButton,
  DialogTitle as MuiDialogTitle,
  Typography,
} from '@mui/material';
import React from 'react';

interface BaseProps {
  children?: React.ReactNode;
}

type CloseButtonProps =
  | {
      onClose: () => void;
      closeAriaLabel: string;
    }
  | {
      onClose?: never;
      closeAriaLabel?: never;
    };

type DialogTitleProps = BaseProps & CloseButtonProps;

const DialogTitle = (props: DialogTitleProps): React.ReactElement => {
  const { children, onClose, closeAriaLabel, ...other } = props;

  return (
    <>
      <MuiDialogTitle {...other} sx={{ margin: 0, padding: 2 }}>
        <Typography sx={{ fontSize: '1.25rem' }}>{children}</Typography>
      </MuiDialogTitle>
      {onClose && (
        <IconButton
          aria-label={closeAriaLabel}
          sx={{ position: 'absolute', right: 2, top: 2, color: 'grey[500]' }}
          onClick={onClose}
          size="large"
        >
          <CloseIcon />
        </IconButton>
      )}
    </>
  );
};

export default DialogTitle;
