import Modal from './Modal';
import Button from './Button';

const ConfirmDialog = ({ open, title = 'Xác nhận', message, confirmText = 'Đồng ý', danger, loading, onConfirm, onClose }) => (
  <Modal
    open={open}
    title={title}
    onClose={onClose}
    footer={
      <>
        <Button variant="secondary" onClick={onClose}>
          Hủy
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
          {confirmText}
        </Button>
      </>
    }
  >
    <p>{message}</p>
  </Modal>
);

export default ConfirmDialog;
