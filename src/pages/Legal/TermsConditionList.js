import React, { useEffect, useState } from "react";
import Modal from "react-modal";
import { HiPencil, HiPlus, HiTrash } from "react-icons/hi";
import { useTerms } from "../../context/TermsContext";
import { useTheme } from "../../context/ThemeContext";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import Pagination from "../../components/common/Pagination";
import Toast from "../../components/common/Toast";
import RichTextEditor from "../../components/common/RichTextEditor";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

Modal.setAppElement("#root");

const TermsConditionList = () => {
  const { darkMode } = useTheme();
  const {
    terms,
    loading,
    error,
    pagination,
    fetchTerms,
    createTerm,
    updateTerm,
    deleteTerm,
    toggleTermStatus,
  } = useTerms();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    term: null,
  });
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "info") => setToast({ message, type });

  useEffect(() => {
    fetchTerms(page, 10);
  }, [fetchTerms, page]);

  const handleEdit = (term) => {
    setEditingTerm(term);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDelete.term) return;
    const result = await deleteTerm(confirmDelete.term._id);
    showToast(
      result.success ? "Term deleted successfully" : result.message,
      result.success ? "success" : "error"
    );
    setConfirmDelete({ show: false, term: null });
  };

  const handleToggleActive = async (term) => {
    const result = await toggleTermStatus(term._id, !term.isActive);
    showToast(
      result.success
        ? term.isActive
          ? "Term deactivated"
          : "Term activated"
        : result.message,
      result.success ? "info" : "error"
    );
  };

  const TermSchema = Yup.object().shape({
    title: Yup.string().trim().required("Title is required"),
    content: Yup.string().trim().required("Content is required"),
  });

  return (
    <div className={`${darkMode ? "dark" : ""}  min-h-screen`}>
      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Terms & Conditions
        </h1>
        <Button
          icon={<HiPlus />}
          onClick={() => {
            setEditingTerm(null);
            setModalOpen(true);
          }}
        >
          Add Terms & Conditions
        </Button>
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow border dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-300">
            Loading...
          </div>
        ) : error ? (
          <div role="alert" className="p-6 text-center text-red-600 dark:text-red-400">
            <p>{error}</p>
            <Button variant="outline" className="mt-3" onClick={() => fetchTerms(page, 10)}>
              Retry
            </Button>
          </div>
        ) : terms.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-300">
            No terms found
          </div>
        ) : (
          <>
          <div className="border-b border-gray-200 bg-slate-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              Total terms:{" "}
              <span className="text-[#BF9B53]">
                {pagination.totalRecords || pagination.total || 0}
              </span>
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Content</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {terms.map((term, index) => (
                  <tr
                    key={term._id}
                    className="border-t dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <td className="px-4 py-3">
                      {(pagination.page - 1) * (pagination.limit || 10) + index + 1}.
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">
                      {term.title}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div
                        className="line-clamp-2 text-gray-600 dark:text-gray-300"
                        dangerouslySetInnerHTML={{ __html: term.content }}
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={term.isActive}
                          onChange={() => handleToggleActive(term)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 rounded-full peer-checked:bg-[#BF9B53] transition"></div>
                        <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-300 ease-in-out peer-checked:translate-x-5"></div>
                      </label>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleEdit(term)}
                          icon={<HiPencil />}
                        />
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirmDelete({ show: true, term })}
                          icon={<HiTrash />}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        {!error && terms.length > 0 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            isLoading={loading}
          />
        )}
      </div>

      {/* MODAL */}
      <Modal
        isOpen={modalOpen}
        contentLabel={editingTerm ? "Edit Terms & Conditions" : "Add Terms & Conditions"}
        overlayClassName="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4"
        onRequestClose={() => setModalOpen(false)}
        className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-xl max-w-3xl mx-auto my-8 outline-none"
      >
        <h2 className="text-lg font-bold mb-4 dark:text-white">
          {editingTerm ? "Edit" : "Add"} Terms & Conditions
        </h2>

        <Formik
          enableReinitialize
          initialValues={{
            title: editingTerm?.title || "",
            content: editingTerm?.content || "",
          }}
          validationSchema={TermSchema}
          onSubmit={async (values, { setSubmitting }) => {
            const trimmedValues = {
              title: values.title.trim(),
              content: values.content.trim(),
            };
            const result = editingTerm
              ? await updateTerm(
                  editingTerm._id,
                  trimmedValues.title,
                  trimmedValues.content
                )
              : await createTerm(trimmedValues.title, trimmedValues.content);
            setSubmitting(false);

            if (result.success) {
              setModalOpen(false);
              showToast("Term saved successfully", "success");
            } else {
              showToast(result.message, "error");
            }
          }}
        >
          {({ isSubmitting, setFieldValue, values }) => (
            <Form className="space-y-4">
              <div>
                <label className="block mb-1 dark:text-white">Title</label>
                <Field
                  name="title"
                  type="text"
                  className="w-full p-2 border rounded dark:bg-gray-800 dark:text-white"
                />
                <ErrorMessage
                  name="title"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>

              <div>
                <label className="block mb-1 dark:text-white">Content</label>
                <RichTextEditor
                  value={values.content}
                  disabled={isSubmitting}
                  onChange={(content) => setFieldValue("content", content)}
                />
                <ErrorMessage
                  name="content"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 mt-2">
                <Button variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save"}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      <ConfirmModal
        show={confirmDelete.show}
        title="Delete Term"
        message="Are you sure you want to delete this term?"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ show: false, term: null })}
        confirmText="Delete"
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default TermsConditionList;
