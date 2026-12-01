import { Button, Dialog, Grid, Link, Typography } from '@mui/material';
import { DialogContent, DialogTitle } from 'datagateway-common';
import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';

type AcceptDataPolicyProps = {
  open: boolean;
  closeDialogue: () => void;
};

const AcceptDataPolicy: React.FC<AcceptDataPolicyProps> = (props) => {
  const [t] = useTranslation();

  const { closeDialogue, open } = props;

  return (
    <Dialog
      onClose={closeDialogue}
      open={open}
      fullWidth={true}
      maxWidth={'sm'}
    >
      <DialogTitle
        onClose={closeDialogue}
        closeAriaLabel={t('acceptDataPolicy.close_aria_label')}
      >
        {t('acceptDataPolicy.dialog_title')}
      </DialogTitle>
      <DialogContent>
        <Grid container flexDirection="column">
          <Grid item>
            <Typography variant="body2" align="left">
              <Trans
                i18nKey="acceptDataPolicy.data_policy"
                components={{
                  Link: <Link />,
                }}
              />
            </Typography>
          </Grid>
          <Grid item alignSelf="end">
            <Button
              variant="contained"
              component={RouterLink}
              to={{
                pathname: '/download/mint',
                state: { fromCart: true },
              }}
            >
              {t('acceptDataPolicy.accept')}
            </Button>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
};

export default AcceptDataPolicy;
